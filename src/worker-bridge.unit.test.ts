import { describe, it, expect, vi } from "vitest";
import { createWorkerBridge } from "./worker-bridge";
import { createLogDispatcher } from "./logs/log-dispatcher";
import { SqliteEvent, type SqliteReqMsg } from "./types/message";

/**
 * Minimal fake Worker used as a test seam via `workerFactory`.
 * Replaces the bundled inline worker so unit tests can simulate
 * worker silence, delayed responses, and unknown request ids.
 */
class FakeWorker {
  private handler: ((event: MessageEvent) => void) | null = null;
  private responseDelayMs: number;
  private respondUnknownId: boolean;

  constructor(
    options: { responseDelayMs?: number; respondUnknownId?: boolean } = {},
  ) {
    this.responseDelayMs = options.responseDelayMs ?? 0;
    this.respondUnknownId = options.respondUnknownId ?? false;
  }

  set onmessage(handler: ((event: MessageEvent) => void) | null) {
    this.handler = handler;
  }

  get onmessage(): ((event: MessageEvent) => void) | null {
    return this.handler;
  }

  postMessage(msg: unknown): void {
    const request = msg as SqliteReqMsg<unknown>;
    const emit = () => {
      if (!this.handler) return;
      let responseId = request.id;
      if (this.respondUnknownId) {
        responseId = request.id + 10_000;
      }
      this.handler({
        data: { id: responseId, success: true, payload: undefined },
      } as MessageEvent);
    };
    if (this.responseDelayMs > 0) {
      setTimeout(emit, this.responseDelayMs);
    } else {
      emit();
    }
  }

  terminate(): void {
    this.handler = null;
  }
}

function makeBridge(options: Parameters<typeof createWorkerBridge>[1]) {
  const dispatcher = createLogDispatcher();
  const logs: { level: string; data: unknown }[] = [];
  dispatcher.register((log) => logs.push(log));
  const worker = new FakeWorker({
    responseDelayMs: (
      options as { factoryOptions?: { responseDelayMs?: number } }
    )?.factoryOptions?.responseDelayMs,
    respondUnknownId: (
      options as { factoryOptions?: { respondUnknownId?: boolean } }
    )?.factoryOptions?.respondUnknownId,
  });
  const bridge = createWorkerBridge(dispatcher, {
    timeoutMs: options?.timeoutMs ?? 100,
    workerFactory: () => worker as unknown as Worker,
  });
  return { bridge, dispatcher, logs, worker };
}

describe("createWorkerBridge message robustness", () => {
  it("resolves a normal request/response round trip", async () => {
    const { bridge } = makeBridge({});
    const result = await bridge.sendMsg<{ value: string }, { sql: string }>(
      SqliteEvent.QUERY,
      {
        sql: "SELECT 1",
      },
    );
    expect(result).toBeUndefined();
  });

  it(
    "rejects with a descriptive error when the worker never responds (timeout)",
    {
      timeout: 3_000,
    },
    async () => {
      // FakeWorker with responseDelayMs = Infinity simulates a wedged worker.
      const dispatcher = createLogDispatcher();
      const worker = new FakeWorker({
        responseDelayMs: 60_000,
      }) as unknown as Worker;
      const bridge = createWorkerBridge(dispatcher, {
        timeoutMs: 80,
        workerFactory: () => worker,
      });
      const start = Date.now();
      await expect(
        bridge.sendMsg<unknown, { sql: string }>(SqliteEvent.EXECUTE, {
          sql: "SELECT 1",
        }),
      ).rejects.toThrow(/did not respond within 80ms/);
      expect(Date.now() - start).toBeLessThan(3_000);
    },
  );

  it(
    "surfaces a warning log for a response with an unknown request id",
    {
      timeout: 3_000,
    },
    async () => {
      const dispatcher = createLogDispatcher();
      const logs: { level: string; data: { id?: number; message?: string } }[] =
        [];
      dispatcher.register((log) => logs.push(log as never));
      const worker = new FakeWorker({
        respondUnknownId: true,
      }) as unknown as Worker;
      const bridge = createWorkerBridge(dispatcher, {
        timeoutMs: 500,
        workerFactory: () => worker,
      });
      await expect(
        bridge.sendMsg<unknown, { sql: string }>(SqliteEvent.QUERY, {
          sql: "SELECT 1",
        }),
      ).rejects.toThrow(/did not respond within 500ms/);
      const relevant = logs.filter(
        (log) => log.level === "error" && log.data?.id != null,
      );
      expect(relevant.length).toBeGreaterThan(0);
      expect(relevant[0].data?.message).toMatch(/unknown request id/i);
    },
  );

  it("keeps serving subsequent requests after an unknown-id response", async () => {
    const dispatcher = createLogDispatcher();
    const worker = new FakeWorker({
      respondUnknownId: false,
    }) as unknown as Worker;
    const bridge = createWorkerBridge(dispatcher, {
      timeoutMs: 500,
      workerFactory: () => worker,
    });
    await bridge.sendMsg<unknown, { sql: string }>(SqliteEvent.QUERY, {
      sql: "SELECT 1",
    });
    await expect(
      bridge.sendMsg<unknown, { sql: string }>(SqliteEvent.QUERY, {
        sql: "SELECT 2",
      }),
    ).resolves.toBeUndefined();
  });
});

it("quarantines a timed-out worker and drops a late reply without reporting a commit", async () => {
  const worker = new FakeWorker({ responseDelayMs: 100 });
  let failures = 0;
  let changes = 0;
  const bridge = createWorkerBridge(createLogDispatcher(), {
    timeoutMs: 15,
    workerFactory: () => worker as unknown as Worker,
    onFatal: () => failures++,
    notifyChange: () => changes++,
  });
  const onmessage = worker.onmessage!;
  const first = bridge.sendMsg(SqliteEvent.EXECUTE);
  const queued = bridge.sendMsg(SqliteEvent.QUERY);
  await Promise.all([
    expect(first).rejects.toThrow(/15ms/),
    expect(queued).rejects.toThrow(/15ms/),
  ]);
  onmessage({
    data: { id: 1, success: true, changed: { tables: ["t"] } },
  } as MessageEvent);
  await expect(bridge.sendMsg(SqliteEvent.QUERY)).rejects.toThrow(/15ms/);
  expect(changes).toBe(0);
  expect(failures).toBe(1);
  expect(worker.onmessage).toBeNull();
});

it.each([
  [SqliteEvent.EXECUTE, 60_000],
  [SqliteEvent.QUERY, 60_000],
  [SqliteEvent.READ_ONLY, 60_000],
  [SqliteEvent.PREVIEW_SEED, 60_000],
  [SqliteEvent.INSPECT, 60_000],
  [SqliteEvent.OPEN, 5_000],
] as const)("bounds %s requests at %i ms", async (event, limit) => {
  vi.useFakeTimers();
  try {
    const worker = new FakeWorker({ responseDelayMs: limit + 1 });
    const bridge = createWorkerBridge(createLogDispatcher(), {
      workerFactory: () => worker as unknown as Worker,
    });
    const rejected = expect(bridge.sendMsg(event)).rejects.toThrow(
      `${limit}ms`,
    );
    await vi.advanceTimersByTimeAsync(limit);
    await rejected;
  } finally {
    vi.useRealTimers();
  }
});
