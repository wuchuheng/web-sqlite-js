import type { Sqlite3, Sqlite3DB, Sqlite3Stmt } from "./jswasm/sqlite3";
import type { ExecParams } from "./types/DB";

export function readRows(
  sqlite: Sqlite3,
  db: Sqlite3DB,
  { sql, bind }: ExecParams,
) {
  let stmt: Sqlite3Stmt | undefined;
  try {
    stmt = prepareRead(sqlite, db, sql);
    if (bind && stmt.parameterCount) stmt.bind(bind);
    const rows = [];
    while (stmt.step()) rows.push(stmt.get(Object.create(null)));
    return rows;
  } finally {
    stmt?.finalize();
    // Unlike a snapshot, this connection must accept writes again even if prepare failed.
    db.checkRc(sqlite.capi.sqlite3_set_authorizer(db, 0, 0));
  }
}

/** Leave the authorizer active through step(), which can recompile a statement. */
export function prepareRead(sqlite: Sqlite3, db: Sqlite3DB, sql: string) {
  if (sql.includes("\0")) throw new Error("SQL contains a NUL character.");
  const { capi, wasm } = sqlite;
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
  const scope = wasm.scopedAllocPush();
  let handle = 0;
  try {
    let text = wasm.scopedAllocCString(sql);
    const statement = wasm.scopedAlloc(8);
    const tail = wasm.scopedAlloc(8);
    // SQLite advances the tail past literals, quoted identifiers and comments.
    while (wasm.heap8u()[text]) {
      db.checkRc(capi.sqlite3_prepare_v3(db, text, -1, 0, statement, tail));
      const next = wasm.peekPtr(statement);
      text = wasm.peekPtr(tail);
      if (!next) continue;
      if (handle) {
        capi.sqlite3_finalize(next);
        throw new Error("Only one query is allowed.");
      }
      handle = next;
    }
    if (!handle) throw new Error("A query is required.");
    const stmt = sqlite.oo1!.Stmt.wrapHandle!(db, handle, true);
    handle = 0;
    if (!stmt.isReadOnly() || !stmt.columnCount) {
      stmt.finalize();
      throw new Error("A read-only query with result columns is required.");
    }
    return stmt;
  } finally {
    if (handle) capi.sqlite3_finalize(handle);
    wasm.scopedAllocPop(scope);
  }
}
