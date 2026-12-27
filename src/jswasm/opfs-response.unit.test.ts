import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, expect, test, vi } from "vitest";
import { readFileSize, waitForResult } from "./opfs-response";

afterEach(() => vi.restoreAllMocks());

test("a stale wake does not release a pending OPFS operation or renew its deadline", () => {
  const view = new Int32Array(new SharedArrayBuffer(4));
  Atomics.store(view, 0, -1);
  vi.spyOn(performance, "now")
    .mockReturnValueOnce(100)
    .mockReturnValueOnce(900);
  const wait = vi
    .spyOn(Atomics, "wait")
    .mockReturnValueOnce("ok")
    .mockImplementationOnce(() => {
      Atomics.store(view, 0, 0);
      return "not-equal";
    });
  expect(waitForResult(view, 0, 0)).toBe(0);
  expect(wait.mock.calls.map((args) => args[3])).toEqual([2900, 2100]);
});

test("an expired or failed OPFS request cannot leak the pending marker into SQLite", () => {
  const view = new Int32Array(new SharedArrayBuffer(4));
  Atomics.store(view, 0, -1);
  expect(() => waitForResult(view, 0, performance.now() - 3001)).toThrow(
    /timeout/,
  );
  Atomics.store(view, 0, -2);
  expect(() => waitForResult(view, 0, performance.now())).toThrow(/dispatch/);
  for (const reply of [null, [], [undefined], ["0"], [-1], [NaN], [1, 2]]) {
    expect(() => readFileSize(reply)).toThrow(/invalid file size/);
  }
  expect(readFileSize([0])).toBe(0);
  expect(readFileSize([34177024])).toBe(34177024);
});

test("the real proxy marks a failed handler terminally instead of leaving a waiter blocked", async () => {
  const source = readFileSync(
    new URL("./sqlite3-opfs-async-proxy.js", import.meta.url),
    "utf8",
  );
  const runtime = {
    TextDecoder,
    TextEncoder,
    performance,
    FileSystemHandle: {},
    FileSystemDirectoryHandle: {},
    FileSystemFileHandle: { prototype: { createSyncAccessHandle: vi.fn() } },
    navigator: { storage: { getDirectory: async () => ({}) } },
    postMessage: vi.fn(),
    onmessage: vi.fn(),
  };
  runInNewContext(source, runtime);
  await vi.waitFor(() => expect(runtime.postMessage).toHaveBeenCalled());
  const ops = [
    "whichOp",
    "rc",
    "xAccess",
    "xClose",
    "xDelete",
    "xDeleteNoWait",
    "xFileSize",
    "xLock",
    "xOpen",
    "xRead",
    "xSync",
    "xTruncate",
    "xUnlock",
    "xWrite",
    "mkdir",
    "opfs-async-shutdown",
  ];
  const opIds = Object.fromEntries(ops.map((op, i) => [op, i]));
  const view = new Int32Array(new SharedArrayBuffer(ops.length * 4));
  // xUnlock receives an unknown file ID before its per-operation try block.
  view[opIds.whichOp] = opIds.xUnlock;
  view[opIds.rc] = -1;
  runtime.onmessage({
    data: {
      type: "opfs-async-init",
      args: {
        opIds,
        sabOP: view.buffer,
        sabIO: new SharedArrayBuffer(128),
        fileBufferSize: 64,
        sabS11nOffset: 64,
        sabS11nSize: 64,
        verbose: 0,
      },
    },
  });
  await vi.waitFor(() => expect(Atomics.load(view, opIds.rc)).toBe(-2));
});
