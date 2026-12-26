import type { Sqlite3, Sqlite3DB } from "../jswasm/sqlite3";

/** Run in the worker on a separate connection, including scripts with explicit COMMIT. */
export function previewSeed(
  sqlite: Sqlite3,
  active: Sqlite3DB,
  sql: string,
): void {
  if (typeof sql !== "string" || !sql.trim()) {
    throw new Error("Seed SQL must be a non-empty string");
  }
  const { capi } = sqlite;
  const copy = new sqlite.oo1!.DB(":memory:", "c");
  try {
    const backup = capi.sqlite3_backup_init(copy, "main", active, "main");
    if (!backup) throw new Error("Unable to copy the active database");
    try {
      const result = capi.sqlite3_backup_step(backup, -1);
      if (result !== capi.SQLITE_DONE) copy.checkRc(result);
    } finally {
      copy.checkRc(capi.sqlite3_backup_finish(backup));
    }

    if (active.selectValue("PRAGMA foreign_keys")) {
      copy.exec("PRAGMA foreign_keys = ON");
    }
    // SQLite also authorizes VACUUM INTO as ATTACH. Block external files and settings.
    copy.checkRc(
      capi.sqlite3_set_authorizer(
        copy,
        (_, action) =>
          action === capi.SQLITE_ATTACH || action === capi.SQLITE_PRAGMA
            ? capi.SQLITE_DENY
            : 0,
        0,
      ),
    );
    copy.exec(sql);
    if (!capi.sqlite3_get_autocommit(copy)) {
      throw new Error("Seed SQL left an unfinished transaction");
    }
  } finally {
    copy.close();
  }
}
