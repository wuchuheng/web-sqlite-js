import { cancelled } from "./cancel";
import {
  createWorkerBridge,
  INSPECTION_TIMEOUT_MS,
  type WorkerBridge,
} from "../worker-bridge";
import type { LogDispatcher } from "../logs/log-dispatcher";
import type {
  DevTool,
  DBInterface,
  InspectionBatch,
  InspectionCursor,
} from "../types/DB";
import { SqliteEvent, type CursorRequest } from "../types/message";

const idleMs = 5 * 60 * 1000;

/** The application keeps its own worker. Only the cursor worker is disposable. */
export function snapshotSession(
  exportFile: DBInterface["export"],
  logger: LogDispatcher,
) {
  let stop: (() => void) | undefined;
  const openCursor: DevTool["openCursor"] = async (
    sql,
    bind,
    { signal } = {},
  ) => {
    if (signal?.aborted) throw cancelled();
    if (stop)
      throw new Error(
        "Close the current snapshot cursor before opening another.",
      );
    if (typeof sql !== "string" || !sql.trim())
      throw new Error("A snapshot query is required.");

    let worker: WorkerBridge | undefined;
    let closed: Error | undefined;
    let closing: Promise<void> | undefined;
    let fetching = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();
    const abort = () => dispose(cancelled());
    function dispose(reason = new Error("The snapshot cursor is closed.")) {
      if (closed) return;
      closed = reason;
      stop = undefined;
      clearTimeout(timer);
      controller.abort();
      signal?.removeEventListener("abort", abort);
      worker?.terminate(reason);
    }
    function armTimer() {
      timer = setTimeout(
        () => dispose(new Error("The snapshot cursor expired.")),
        idleMs,
      );
    }
    stop = abort;
    signal?.addEventListener("abort", abort, { once: true });
    try {
      const snapshot = await exportFile({ signal: controller.signal });
      if (closed) throw closed;
      worker = createWorkerBridge(logger, { timeoutMs: INSPECTION_TIMEOUT_MS });
      const columns = await worker.sendMsg<string[], CursorRequest>(
        SqliteEvent.CURSOR_OPEN,
        { snapshot, sql, bind },
      );
      if (closed) throw closed;
      armTimer();
      const cursor: InspectionCursor = {
        columns,
        async fetch(limit = 500) {
          if (closed) throw closed;
          if (closing) throw new Error("The snapshot cursor is closing.");
          if (fetching)
            throw new Error("A cursor fetch is already in progress.");
          if (!Number.isInteger(limit) || limit < 1 || limit > 1000)
            throw new RangeError(
              "Fetch limit must be an integer from 1 to 1000.",
            );
          clearTimeout(timer);
          fetching = true;
          try {
            const batch = await worker!.sendMsg<InspectionBatch>(
              SqliteEvent.CURSOR_FETCH,
              limit,
            );
            if (closed) throw closed;
            if (batch.done) dispose();
            else armTimer();
            return batch;
          } catch (error) {
            dispose();
            throw error;
          } finally {
            fetching = false;
          }
        },
        async close() {
          if (closed) return;
          if (fetching) return abort();
          return (closing ??= worker!
            .sendMsg<void>(SqliteEvent.CURSOR_CLOSE)
            .finally(() => dispose()));
        },
      };
      return cursor;
    } catch (error) {
      const failure = closed ?? error;
      dispose();
      throw failure;
    }
  };
  return { openCursor, invalidate: () => stop?.() };
}
