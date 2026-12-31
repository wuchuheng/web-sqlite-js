import type { Sqlite3Capi, Sqlite3DB } from "./jswasm/sqlite3";
import type { DatabaseChange } from "./types/DB";

/** Gather SQLite's write targets at prepare time, avoiding a JS callback per row. */
export function watchCommits(capi: Sqlite3Capi, db: Sqlite3DB) {
  const pending = new Set<string>();
  let unknown = false;
  // A transaction may span requests, and one script may commit several times.
  let committed: Set<string> | null | undefined;

  function reset() {
    pending.clear();
    unknown = false;
  }

  capi.sqlite3_rollback_hook(db, reset, 0);
  capi.sqlite3_commit_hook(
    db,
    () => {
      if (unknown || !pending.size) committed = null;
      else if (committed !== null) {
        committed ??= new Set();
        for (const table of pending) committed.add(table);
      }
      reset();
      return 0;
    },
    0,
  );

  function observe() {
    db.checkRc(
      capi.sqlite3_set_authorizer(
        db,
        (_, action, name, _detail, schema) => {
          switch (action) {
            case capi.SQLITE_INSERT:
            case capi.SQLITE_UPDATE:
            case capi.SQLITE_DELETE:
              if (schema === "main" && name && !name.startsWith("sqlite_"))
                pending.add(name);
              else unknown = true;
              break;
            case capi.SQLITE_SELECT:
            case capi.SQLITE_READ:
            case capi.SQLITE_FUNCTION:
            case capi.SQLITE_RECURSIVE:
            case capi.SQLITE_TRANSACTION:
              break;
            case capi.SQLITE_SAVEPOINT:
              if (name === "ROLLBACK") unknown = true;
              break;
            default:
              // Schema changes and operations outside ordinary DML can affect any object.
              unknown = true;
          }
          return 0;
        },
        0,
      ),
    );
  }
  observe();

  function take(): DatabaseChange | undefined {
    // Failed prepares and read-only statements may never reach a transaction hook.
    if (capi.sqlite3_get_autocommit(db)) reset();
    const tables = committed;
    committed = undefined;
    if (tables !== undefined) return { tables: tables && [...tables] };
  }

  return { observe, take };
}
