const OPFS_TIMEOUT_MS = 3_000;
export const OPFS_PENDING = -1;

/** Private to one SQLite worker. A late proxy reply must never be reused. */
export let opfsFailure: Error | undefined;

export function failOpfs(op: string, cause: unknown, proxy: Worker): void {
  if (opfsFailure) return;
  opfsFailure = new Error(
    `OPFS ${op} failed (${String(cause)}). Reopen the database and verify any pending writes.`,
  );
  proxy.terminate();
}

export function waitForResult(
  view: Int32Array,
  slot: number,
  start: number,
): number {
  // A delayed notification from the previous call can wake this worker early.
  while (true) {
    const result = Atomics.load(view, slot);
    if (result >= 0) return result;
    if (result !== OPFS_PENDING) {
      throw new Error("proxy dispatch failed");
    }

    const elapsed = performance.now() - start;
    const remaining = OPFS_TIMEOUT_MS - elapsed;
    if (remaining <= 0) {
      throw new Error(`timeout after ${Math.round(elapsed)}ms`);
    }

    Atomics.wait(view, slot, OPFS_PENDING, remaining);
  }
}

export function readFileSize(reply: unknown): number {
  if (
    !Array.isArray(reply) ||
    reply.length !== 1 ||
    !Number.isSafeInteger(reply[0]) ||
    reply[0] < 0
  ) {
    throw new Error("invalid file size reply");
  }
  return reply[0];
}
