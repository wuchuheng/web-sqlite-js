# Web SQLite inspection API · 2.4.0 beta

The application and the extension share the connection in `window.sqlite[name]`. Each call runs on that connection's mutex and its existing worker. The [discovery contract](DATABASE_DISCOVERY_CHARTER.md) still has three window events. Data invalidation belongs to a database instance.

## Try the beta

[Load the DevTools extension](https://github.com/wuchuheng/web-sqlite-js-devtools#readme) and open the [practice database](https://web-sqlite-js.wuchuheng.com/#practice). Select `local-demo` in the SQLite panel. To reproduce this setup in your own app, enable cross-origin isolation and run `npm install web-sqlite-js@2.4.0-beta.1`.

### Storage boundary

The 2.4.0-beta.1 build opens `<name>/metadata.sqlite3` and `<name>/versions/<version>.sqlite3` (or `<version>.dev.sqlite3`). `getInfo().filename` is the directory name. Both migration entry points reserve `0.0.0` for the initial database. The initial history row has mode `release`. A database with only this row has zero user migrations.

The 2.3.1 and 2.4.0-beta.0 directory `<name>.sqlite3/` is independent and is never automatically migrated. Test with a fresh database or back up the old one first. Reinstalling a different package version does not move rows between formats.

## Observe writes

```ts
const db = window.sqlite["local-demo"];
if (db) {
  const stop = db.onChange(() => {
    void db.query("SELECT count(*) AS n FROM users").then(console.table);
  });
  // Call stop() when the view is disposed.
}
```

The worker registers a SQLite commit hook on the active connection. It records a flag and sends the flag with the SQL reply. Listeners run outside SQLite. Each worker request produces at most one invalidation, including a script with several auto-committed statements. An earlier commit still matters if a later statement fails. A read, a rolled-back transaction, a metadata write and a seed preview do not require a refresh. Switching versions triggers a refresh after the metadata commits.

Treat this as a reason to read again. It identifies neither individual rows nor changes made from other connections. A listener should only read data. Unsubscribe when leaving a view. Reopening the same name creates a new subscription target.

## Inspect one execution

```ts
const result = await db.devTool.execute("SELECT ? AS value, NULL AS value", [
  9223372036854775807n,
]);
console.log(result.columns, result.rows);
```

- SQLite executes the supplied script once. The result contains the first row-producing statement's ordered column names and positional rows. Empty results keep their headers and duplicate aliases remain distinct.
- At most 10,000 rows are returned. Check `truncated` before exporting. Use a narrower query to read more. Binary values remain byte arrays and 64-bit integers can be bigint values.
- `duration` is in milliseconds. `changes` is the difference in SQLite's total change counter for the script. Trigger writes count and an explicit rollback does not reverse that counter. Use `onChange` to invalidate a view. `lastInsertRowid` appears when the connection's last insert ID changed.
- Writes affect the app. For atomic work, include the entire transaction in one call. A script that leaves a transaction open is rolled back and rejected. An already open manual application transaction blocks inspection and version changes.
- SQL log data includes `sql`, `bind`, `duration` and `source` (app, devtools or internal). Statements inside `db.transaction` share a numeric `transactionId` scoped to the connection. Failures carry an error message. Parameters can include sensitive values.

## Inspect and test releases

`await db.devTool.getInfo()` returns the OPFS directory name in `filename`, the active `version` and `mode`, and the runtime `sqliteVersion` and `libraryVersion`. `await db.devTool.getReleases()` reads the ordered metadata, including the default entry and development copies. Old records may lack original SQL.

`await db.devTool.previewSeed(sql)` runs on a separate in-memory backup of the active main database. The worker discards it after success or failure. The preview requires enough memory for the copy and rejects external attachments, VACUUM INTO, PRAGMA and unfinished transactions. Temporary tables and other connection-local state are outside this copy.

Pass the version displayed during review as the optional last argument to `release(config, expectedVersion)` and `rollback(target, expectedVersion)`. The library checks it inside the mutex. A successful dev release switches the app to a persistent copy. Rollback removes every newer dev copy, including its data. Roll back to the last formal release before applying new application releases.

## Distribution

Pin the Playground and install examples to the same published npm version. Verify the installed version with `await window.sqlite["local-demo"].devTool.getInfo()` in practice mode. Run `npm run package:publish:beta` from a beta revision and check `npm view web-sqlite-js dist-tags`. Increment the prerelease number for each subsequent publication. Use `npm run package:publish` only for a stable version.
