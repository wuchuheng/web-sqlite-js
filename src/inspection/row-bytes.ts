import type { Sqlite3Capi, Sqlite3Stmt } from "../jswasm/sqlite3";

/** Measure SQLite values before creating any JS string or byte array. */
export function rowBytes(
  capi: Sqlite3Capi,
  stmt: Sqlite3Stmt,
  budget: number,
): number {
  let bytes = 0;
  for (let i = 0; i < stmt.columnCount; i++) {
    const type = capi.sqlite3_column_type(stmt, i);
    bytes +=
      type === capi.SQLITE_TEXT || type === capi.SQLITE_BLOB
        ? Math.max(8, capi.sqlite3_column_bytes(stmt, i))
        : 8;
    if (bytes > budget) break;
  }
  return bytes;
}
