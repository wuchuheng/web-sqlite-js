import { rowBytes } from "./row-bytes";
import type { Sqlite3, Sqlite3DB, Sqlite3Stmt } from "../jswasm/sqlite3";
import type { InspectionBatch } from "../types/DB";
import type { CursorRequest } from "../types/message";

const batchBytes = 2 * 1024 * 1024;
const freeOnClose = 1;
const readOnly = 4;

/** The File is an independent export. This worker never opens an OPFS handle. */
async function loadImage(sqlite: Sqlite3, copy: Sqlite3DB, file: File) {
  if (!file.size) return;
  const { capi, wasm } = sqlite;
  const memory = file.size <= 0x7fffffff ? capi.sqlite3_malloc(file.size) : 0;
  if (!memory) throw new Error("Insufficient SQLite memory for this snapshot.");
  try {
    // Avoid allocating a second full image in the worker's JavaScript heap.
    const chunk = 1024 * 1024;
    for (let offset = 0; offset < file.size; offset += chunk) {
      const bytes = await file.slice(offset, offset + chunk).arrayBuffer();
      wasm.heap8u().set(new Uint8Array(bytes), memory + offset);
    }
  } catch (error) {
    capi.sqlite3_free(memory);
    throw error;
  }
  // FREEONCLOSE transfers ownership even when SQLite rejects the image.
  const length = BigInt(file.size);
  copy.checkRc(
    capi.sqlite3_deserialize(
      copy,
      "main",
      memory,
      length,
      length,
      freeOnClose | readOnly,
    ),
  );
}

/** SQLite advances the tail past literals, quoted identifiers and comments. */
function prepareRead(sqlite: Sqlite3, db: Sqlite3DB, sql: string) {
  if (sql.includes("\0")) throw new Error("SQL contains a NUL character.");
  const { capi, wasm } = sqlite;
  const scope = wasm.scopedAllocPush();
  let handle = 0;
  try {
    let text = wasm.scopedAllocCString(sql);
    const statement = wasm.scopedAlloc(8);
    const tail = wasm.scopedAlloc(8);
    while (wasm.heap8u()[text]) {
      db.checkRc(capi.sqlite3_prepare_v3(db, text, -1, 0, statement, tail));
      const next = wasm.peekPtr(statement);
      text = wasm.peekPtr(tail);
      if (!next) continue;
      if (handle) {
        capi.sqlite3_finalize(next);
        throw new Error("A snapshot cursor accepts only one query.");
      }
      handle = next;
    }
    if (!handle) throw new Error("A snapshot query is required.");
    const stmt = sqlite.oo1!.Stmt.wrapHandle!(db, handle, true);
    handle = 0;
    if (!stmt.isReadOnly() || !stmt.columnCount) {
      stmt.finalize();
      throw new Error("A snapshot cursor requires a read-only query.");
    }
    return stmt;
  } finally {
    if (handle) capi.sqlite3_finalize(handle);
    wasm.scopedAllocPop(scope);
  }
}

export async function prepareSnapshot(sqlite: Sqlite3, request: CursorRequest) {
  const { capi } = sqlite;
  const db = new sqlite.oo1!.DB(":memory:", "c");
  let statement: Sqlite3Stmt | undefined;
  const close = () => {
    statement?.finalize();
    statement = undefined;
    db.close();
  };
  try {
    await loadImage(sqlite, db, request.snapshot);
    db.exec("PRAGMA query_only = ON");
    const allowed = new Set([
      capi.SQLITE_READ,
      capi.SQLITE_SELECT,
      capi.SQLITE_FUNCTION,
      capi.SQLITE_RECURSIVE,
    ]);
    db.checkRc(
      capi.sqlite3_set_authorizer(
        db,
        (_, action) => (allowed.has(action) ? 0 : capi.SQLITE_DENY),
        0,
      ),
    );
    const stmt = prepareRead(sqlite, db, request.sql);
    statement = stmt;
    if (request.bind && stmt.parameterCount) stmt.bind(request.bind);
    const columns = stmt.getColumnNames([]);
    // Retain the SQLite row, without making a JS copy, until its batch has room.
    let pending = false;
    function fetch(limit: number): InspectionBatch {
      const start = performance.now();
      const rows: InspectionBatch["rows"] = [];
      let bytes = 0;
      while (pending || stmt.step()) {
        pending = true;
        if (rows.length === limit) break;
        const size = rowBytes(capi, stmt, batchBytes);
        if (size > batchBytes)
          throw new Error("A single row exceeds the 2 MiB cursor batch limit.");
        if (bytes + size > batchBytes) break;
        rows.push(stmt.get([]));
        bytes += size;
        pending = false;
      }
      return { rows, done: !pending, duration: performance.now() - start };
    }
    return { columns, fetch, close };
  } catch (error) {
    close();
    throw error;
  }
}
