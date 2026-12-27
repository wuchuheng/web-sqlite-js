/** Private to one SQLite worker. A late proxy reply must never be reused. */
export let opfsFailure: Error | undefined;

export function failOpfs(op: string, cause: unknown, proxy: Worker): void {
  if (opfsFailure) return;
  opfsFailure = new Error(
    `OPFS ${op} failed (${String(cause)}). Reopen the database and verify any pending writes.`,
  );
  proxy.terminate();
}

/** A notify for the previous call can arrive between our store and wait. */
export function waitForResult(
  view: Int32Array,
  slot: number,
  start: number,
): number {
  for (;;) {
    const result = Atomics.load(view, slot);
    if (result >= 0) return result;
    if (result !== -1) throw new Error("proxy dispatch failed");
    const elapsed = performance.now() - start;
    if (elapsed >= 3000)
      throw new Error(`timeout after ${Math.round(elapsed)}ms`);
    Atomics.wait(view, slot, -1, 3000 - elapsed);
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
