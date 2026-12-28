---
description: Look up web-sqlite-js methods for opening a browser database, binding SQL parameters, reading rows, running transactions and downloading database snapshots.
---

# API Reference

These examples cover `web-sqlite-js@2.6.1`, the version used in [Quick Start](/getting-started) and the [Playground](/#playground). The [first example](#opendb-filename-options) opens a database, creates a table and closes the connection.

## Method index {#dbinterface}

| Task                                     | Method                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------- |
| Open a database                          | [`openDB`](#opendb-filename-options)                                      |
| Change a table or its rows               | [`db.exec`](#db-exec-sql-params)                                          |
| Get rows                                 | [`db.query`](#db-query-t-sql-params)                                      |
| Commit multiple operations together      | [`db.transaction`](#db-transaction-fn)                                    |
| Export the current SQLite database       | [`db.export`](#db-export)                                                 |
| Request a browser download               | [`db.download`](#db-download)                                             |
| Read in batches                          | [`db.devTool.openCursor`](#db-devtool-open-cursor)                        |
| Release the connection                   | [`db.close`](#db-close)                                                   |
| Discover open databases                  | [`window.sqlite`](#window-sqlite)                                         |
| Listen to log events                     | [`db.onLog`](#db-onlog-callback)                                          |
| Refresh after commits or version changes | [`db.onChange`](#db-onchange-callback)                                    |
| Inspect ordered columns and rows         | [`db.devTool.execute`](#db-devtool-execute)                               |
| Inspect versions or test a seed          | [`db.devTool.getInfo`, `getReleases` and `previewSeed`](#beta-inspection) |
| Try a schema change                      | [`db.devTool.release`](#db-devtool-release-config)                        |
| Remove development versions              | [`db.devTool.rollback`](#db-devtool-rollback-version)                     |

## openDB {#opendb-filename-options}

Open or create a database in the browser's [private file system](/storage).

`openDB(filename: string, options?: OpenDBOptions): Promise<DBInterface>`

| Parameter                                                                          | Meaning                                                                                                                                                     |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <span id="filename-string"></span>`filename`                                       | Required database name. The library trims whitespace and removes one trailing `.sqlite3`. The resulting name must be a valid, nonempty OPFS directory name. |
| <span id="options-releases-releaseconfig-debug-boolean"></span>`options.releases?` | [ReleaseConfig](#releaseconfig) array, in ascending version order.                                                                                          |
| `options.debug?`                                                                   | Boolean. Set to `true` for [console SQL logs](/debugging).                                                                                                  |

A new database starts at version `0.0.0`. For example, `openDB("users.sqlite3")` opens `users/versions/0.0.0.sqlite3` on first use. If you are upgrading from 2.3.1 or 2.4.0-beta.0, [the storage layout has changed](/releases#version-files). Existing rows stay in the old directory.

**Returns** a promise for a connection to the active database. The default and named `openDB` exports refer to the same function.

**Errors** include [missing shared memory](/troubleshooting#sharedarraybuffer), a [duplicate open](/troubleshooting#duplicate-open), unavailable storage and invalid migration history.

**Example** — Run this complete module in a [configured app](/getting-started#setup-http-headers). It uses a separate database named `api-example`. To try `exec`, `query`, `transaction` or `onLog`, add one snippet at a time at the comment. Leave the single `close()` in `finally`.

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-example");
try {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT)",
  );
  await db.exec("INSERT OR IGNORE INTO users VALUES (?, ?)", [1, "Alice"]);
  console.log(await db.query("SELECT * FROM users WHERE id = 1"));
  // Try a method here while db is open.
} finally {
  await db.close();
}
```

The first run and a reload both print `[{ id: 1, username: "Alice" }]`. If your app already has this database open, reuse that connection until the last consumer finishes.

## window.sqlite {#window-sqlite}

Read the current window's connections in the console or through [DevTools](/devtools). Both `openDB("users")` and `openDB("users.sqlite3")` use the key `users`. Only one of them can be open at a time in the same window. Each iframe has its own collection.

```js
const db = window.sqlite?.["users"];
if (db) console.table(await db.query("SELECT 1 AS ok"));
```

The registry reserves each name as soon as opening starts. Only a successful open adds an entry. The name remains reserved until the worker confirms close.

Each snapshot is read-only. Its values are the actual application connections, so SQL writes and calls to `close()` affect the application. To see later changes, read `window.sqlite` again. Listeners can subscribe before the first import.

| Event on `window`   | When it fires                                             | What to read                                     |
| ------------------- | --------------------------------------------------------- | ------------------------------------------------ |
| `web-sqlite:ready`  | Once when the collection becomes available, even if empty | `Object.keys(window.sqlite)`                     |
| `web-sqlite:opened` | After a successful open                                   | `window.sqlite[event.detail.dbName]`             |
| `web-sqlite:closed` | After a successful close                                  | `event.detail.dbName` identifies the removed key |

Install the listeners first and take one initial snapshot. Past events are never replayed. A failed open or close produces no lifecycle event. Unloading the page does not guarantee a final close notification.

```js
function watchDatabases(onNames) {
  function sync() {
    if (window.sqlite) onNames(Object.keys(window.sqlite));
  }

  window.addEventListener("web-sqlite:ready", sync);
  window.addEventListener("web-sqlite:opened", sync);
  window.addEventListener("web-sqlite:closed", sync);
  sync();

  return () => {
    window.removeEventListener("web-sqlite:ready", sync);
    window.removeEventListener("web-sqlite:opened", sync);
    window.removeEventListener("web-sqlite:closed", sync);
  };
}

const stop = watchDatabases(console.log);
// Call stop() when your view unmounts.
```

If another script already owns `window.sqlite`, the library leaves it untouched and skips these events. The legacy `window.__web_sqlite.databases["users.sqlite3"].db` and `onDatabaseChange` interface remain available.

## db.exec {#db-exec-sql-params}

Execute a statement or SQL script. Use [`db.query`](#db-query-t-sql-params) to retrieve rows.

`exec(sql: string, params?: SQLParams): Promise<ExecResult>`

| Parameter | Meaning                                            |
| --------- | -------------------------------------------------- |
| `sql`     | SQL text such as `CREATE TABLE` or `UPDATE`.       |
| `params?` | [Bound values](#sql-parameters) for the statement. |

**Returns** metadata with optional `changes` and `lastInsertRowid` fields, each a `number` or `bigint`. `changes` reports the most recent insert, update or delete. Read `lastInsertRowid` after a successful insert. Other operations may leave it unchanged.

**Errors** include invalid SQL, failed constraints and invalid bindings.

```js
const result = await db.exec("UPDATE users SET username = ? WHERE id = ?", [
  "Alice",
  1,
]);
console.log(result.changes); // 1
```

Use [a transaction](#db-transaction-fn) if several writes must all succeed together. One call to `exec` can run multiple statements without grouping them into a transaction.

## db.query {#db-query-t-sql-params}

Read rows as objects keyed by column name or alias.

`query<T = unknown>(sql: string, params?: SQLParams): Promise<T[]>`

| Parameter | Meaning                                                                         |
| --------- | ------------------------------------------------------------------------------- |
| `sql`     | A nonempty query that returns rows.                                             |
| `params?` | [Bound values](#sql-parameters) for the query.                                  |
| `T`       | Optional TypeScript type for one result row. It does not validate runtime data. |

**Returns** an array of rows, or `[]` if nothing matches.

**Errors** include an empty query, invalid SQL and references to missing columns.

```js
const rows = await db.query("SELECT username FROM users WHERE id = $id", {
  $id: 1,
});
console.log(rows); // [{ username: "Alice" }]
```

Change `$id` to `-1` in the example database to get `[]`. Check for an empty array before reading `rows[0]`. See [typed query results](/essentials#queries).

## db.transaction {#db-transaction-fn}

Group operations so they commit or roll back together.

`transaction<T>(fn: transactionCallback<T>): Promise<T>`

| Parameter | Meaning                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------- |
| `fn`      | An async function of type `(tx: Transaction) => Promise<T>`. Use the supplied `tx.exec` and `tx.query` inside it. |

**Returns** the callback result after commit.

**Errors** from the callback trigger a rollback and reject the promise. Catch errors outside the callback so SQLite can roll back. See [transaction and rollback examples](/transactions).

```js
const name = await db.transaction(async (tx) => {
  const rows = await tx.query("SELECT username FROM users WHERE id = 1");
  return rows[0].username;
});
console.log(name); // Alice
```

Await each `tx` operation inside the callback. Calling a saved transaction method after the callback finishes rejects with `Transaction is no longer active`. Awaiting the outer `db.query` or `db.exec` inside this callback can [stall the transaction](/troubleshooting#why-does-my-transaction-hang). The outer connection waits for the callback to finish.

## Export a SQLite file {#db-export}

Use `db.export(options?: { signal?: AbortSignal }): Promise<File>` when your app needs a snapshot of the active main database. It returns a browser `File` without opening a download prompt.

```js
import openDB from "web-sqlite-js";

const db = await openDB("notes");
try {
  await db.exec("CREATE TABLE IF NOT EXISTS notes(body TEXT)");
  const file = await db.export();
  console.log(file.name, file.type); // notes-0.0.0.sqlite3 application/vnd.sqlite3
} finally {
  await db.close();
}
```

Use `file.stream().pipeTo(writable)` for an existing writable stream. Read `file.arrayBuffer()` only if a complete in-memory copy fits. For a download button, use [`db.download()`](#db-download). The name includes the migration number, for example `notes-1.2.0.sqlite3`. The MIME type is `application/vnd.sqlite3`. A never-written database can be empty.

- The connection queues the export with other operations. Call it after awaiting `db.transaction()`. Awaiting a second operation on the same connection inside a transaction callback would block that transaction. Finish any manual transaction first.
- A SQLite read lock protects the copy. Writers may wait while bytes are captured. Later writes, rollback and closing the connection leave the returned File unchanged. A closed handle, unsupported journal mode such as WAL or OFF, or failed read rejects the operation. Pass `{ signal: controller.signal }` to cancel. The copy checks the signal between chunks.
- The file contains only the current main database. Keep the metadata catalog, attached databases and historical files separately if needed. A physical copy can include free pages containing deleted data. Treat the whole file as sensitive.

## Download the current database {#db-download}

**New in 2.6.0.** Call `await db.download()` from a click handler to download the same committed snapshot as [`db.export()`](#db-export). The suggested filename includes the migration version, for example `notes-1.2.0.sqlite3`. No extension is required.

After running the export example above, try this in a page module. If your app already has `notes` open, reuse that connection and call only `await db.download()` in your handler.

```js
import openDB from "web-sqlite-js";

const button = document.createElement("button");
button.textContent = "Download notes";
document.body.append(button);
button.addEventListener("click", async () => {
  const db = await openDB("notes");
  try {
    await db.download();
  } finally {
    await db.close();
  }
});
```

`db.download(options?: { signal?: AbortSignal }): Promise<void>` resolves after requesting the download. The browser controls the save location and may block the request. A resolved promise cannot confirm that a file reached disk. Pass `{ signal: controller.signal }` to cancel before dispatch. As with `db.export()`, wait for any transaction to finish first.

## db.close {#db-close}

Close the connection and release its name for [reopening](#opendb-filename-options).

`close(): Promise<void>`

**Parameters** — None. **Returns** a promise that resolves with no value when the worker has closed the database. Files remain in storage.

**Errors** during worker communication can reject the promise. Await the close before reopening.

This line is already in the `finally` block of the [complete module](#opendb-filename-options). Call it once when you finish using the connection.

```js
await db.close();
```

## db.onLog {#db-onlog-callback}

Register a listener for future log events on this connection.

`onLog(callback: (log: LogEntry) => void): () => void`

| Parameter  | Meaning                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------- |
| `callback` | Receives an entry with `level` (`"debug"`, `"info"` or `"error"`) and `data` of type `unknown`. |

**Returns** an unsubscribe function immediately. Save the function and call it when the listener is no longer needed. Use a different callback for each independent listener.

**Errors** thrown synchronously by a listener are logged to the console. They do not stop other listeners from receiving the event.

```js
const unsubscribe = db.onLog((entry) => console.log(entry.level));
try {
  await db.query("SELECT 1"); // Logs "debug"
} finally {
  unsubscribe();
}
```

See [logging and filtering](/debugging#logging).

## db.onChange {#db-onchange-callback}

`onChange(callback: () => void): () => void`

Subscribe to commits and version switches on this connection. Use a notification to read fresh data. Several commits in a single SQL call can produce one notification. A read, a rolled-back transaction or a seed preview leaves the view unchanged.

```js
const stop = db.onChange(() => {
  void db.query("SELECT count(*) AS n FROM users").then(console.table);
});
// Call stop() when the view unmounts.
```

The callback receives no row details. Avoid writes inside it because another commit can trigger it again. If you close and reopen the database, subscribe to the new connection. To follow opens and closes in the current window, use the [lifecycle events](#window-sqlite).

## db.devTool {#db-devtool}

`db.devTool.release()` creates a **persistent development copy**. The app starts using that copy immediately. To apply a formal release, supply `options.releases` to `openDB`. See [release and dev modes](/releases#release-and-dev). The methods work independently of the [extension](/devtools).

### db.devTool.execute {#db-devtool-execute}

`execute(sql: string, params?: SQLParams): Promise<InspectionResult>`

Run a script once on the application's connection. The first result set keeps column order and duplicate aliases. Even an empty result includes the column names.

```js
const result = await db.devTool.execute("SELECT ? AS value, NULL AS value", [
  7,
]);
console.log(result.columns); // ["value", "value"]
console.log(result.rows); // [[7, null]]
```

- `rows` contains up to 10,000 rows. If `truncated` is true, narrow the query before exporting.
- `duration` is in milliseconds. `changes` counts changes during the script, including trigger writes. A rollback does not undo that counter. `lastInsertRowid` appears when the connection's last insert ID changes.
- **Writes affect the app.** Finish any open transaction first. Include `BEGIN` and `COMMIT` in the same call for atomic changes. The worker rolls back an unfinished transaction and rejects the call.

### Stream one read-only query {#db-devtool-open-cursor}

`openCursor(sql, params?, { signal }?)` prepares one read-only statement on an independent snapshot of main. Use the returned column names and positional rows to preserve duplicate aliases.

```js
const controller = new AbortController();
const cursor = await db.devTool.openCursor(
  "SELECT id, username FROM users WHERE id >= ? ORDER BY id",
  [1],
  { signal: controller.signal },
);
try {
  console.log(cursor.columns);
  for (;;) {
    const { rows, done } = await cursor.fetch(500);
    console.table(rows);
    if (done) break;
  }
} finally {
  await cursor.close();
}
```

A fetch returns up to 1,000 rows and 2 MiB of values. Check `done` even for a short batch. A larger single row rejects the read. Select smaller fields or use `length(blob_column)`. One cursor can be open per connection. It expires after five idle minutes. Close, rollback or a version switch ends inspection. The worker needs memory for the database image and any SQLite working data. This bounds result transfer and leaves later app writes out of the snapshot.

To stop a live script use `db.devTool.execute(sql, params, { signal: controller.signal })` and call `controller.abort()`. An `AbortError` confirms cancellation. Previously committed statements can persist. Check the database before deciding whether to run a failed write again. Live inspection stops returning rows at 10,000 rows or 8 MiB of values. Live commands and individual snapshot requests time out after 60 seconds. Ordinary app worker requests retain their five-second deadline. Use transactions for bulk writes.

### Inspect versions and preview a seed {#beta-inspection}

Try this in the [example module](#opendb-filename-options) while `db` is open. The final query still returns Alice.

```js
const {
  version: migrationVersion,
  mode,
  libraryVersion,
  sqliteVersion,
} = await db.devTool.getInfo();
console.log(migrationVersion, mode); // 0.0.0 release
console.log("web-sqlite-js", libraryVersion, "SQLite", sqliteVersion);
console.table(await db.devTool.getReleases());
await db.devTool.previewSeed("UPDATE users SET username = 'Sam' WHERE id = 1");
console.log(await db.query("SELECT username FROM users WHERE id = 1"));
```

`getInfo()` reports the open connection. Its three version fields can change independently.

| Field            | Meaning                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| `version`        | The active migration, initially `0.0.0`. Switching to a development copy or rolling back changes this value. |
| `libraryVersion` | The version of `web-sqlite-js` that opened this connection.                                                  |
| `sqliteVersion`  | The SQLite engine version returned by `SELECT sqlite_version()`.                                             |

The same result includes the OPFS directory name in `filename` and the active copy's `mode` (`release` or `dev`).

- `getReleases()` returns the history in creation order. Each entry includes `version`, `mode`, `migrationSQL` and `seedSQL`. The initial `0.0.0` entry has mode `release`, empty migration SQL and a null seed.
- `previewSeed(sql)` runs only the supplied SQL on an in-memory copy of the current main database. It discards the copy on success or failure. Temporary tables and pending migrations are outside this copy. The method resolves with no value on success. It rejects external attachments, `VACUUM INTO`, `PRAGMA` and unfinished transactions.

### db.devTool.release {#db-devtool-release-config}

::: warning Use the migration example for these two snippets
Start with the [migration module](/releases#usage) at `1.1.0` with no development versions. Paste both snippets below in order inside that module's `try` block, then run it once. Keep the same connection open through rollback. Rolling back **deletes all newer development copies and their data**.
:::

Create a development copy, run the migration and optional seed, then switch to the copy. Reopening with the same configuration restores the development copy. [Roll back before shipping a new app migration](/releases#ship-a-migration).

`release(input: ReleaseConfig, expectedVersion?: string): Promise<void>`

| Parameter          | Meaning                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| `input`            | A [release configuration](#releaseconfig) with a version higher than the active one.               |
| `expectedVersion?` | Version you reviewed before confirming. The request fails if the active version has since changed. |

**Returns** a promise that resolves with no value after the new version becomes active.

**Errors** include invalid versions, a version at or below the latest version and failed SQL.

```js
await db.devTool.release({
  version: "1.2.0",
  migrationSQL: "ALTER TABLE users ADD COLUMN color TEXT DEFAULT 'blue'",
});
```

The active copy is now `1.2.0.dev.sqlite3`. Continue immediately with the next snippet to inspect it and switch back.

### db.devTool.rollback {#db-devtool-rollback-version}

Reopen a previous version and **delete all newer development copies and their data**. See [development versions](/releases#dev-versions).

`rollback(version: string, expectedVersion?: string): Promise<void>`

| Parameter          | Meaning                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `version`          | Existing target version at or above the latest release. Use `"0.0.0"` if the app has no formal migrations. |
| `expectedVersion?` | Version you reviewed before confirming. The request fails if the active version has since changed.         |

**Returns** a promise that resolves with no value after switching to the target.

**Errors** include invalid or missing versions and attempts to roll back below the latest release. If cleanup fails after the switch, check `getInfo()` and `getReleases()` before retrying. The rollback may have committed before the error.

```js
try {
  console.log(await db.query("SELECT color FROM users")); // [{ color: "blue" }]
} finally {
  await db.devTool.rollback("1.1.0");
}
console.log(await db.query("SELECT role FROM users")); // [{ role: "reader" }]
```

## ReleaseConfig {#releaseconfig}

Each entry in `options.releases` describes one [database migration](/releases).

| Field          | Type               | Meaning                                                                                             |
| -------------- | ------------------ | --------------------------------------------------------------------------------------------------- |
| `version`      | `string`           | Three numbers with no leading zeros, such as `1.1.0`. `0.0.0` is reserved for the initial database. |
| `migrationSQL` | `string`           | Nonempty SQL to apply to the previous version.                                                      |
| `seedSQL?`     | `string` or `null` | Optional SQL to populate data after the migration.                                                  |

## SQL parameters {#sql-parameters}

`SQLParams` accepts a positional array (`SqlValue[]`) or a named object (`Record<string, SqlValue>`). A `SqlValue` can be `null`, `number`, `string`, `boolean`, `bigint`, `Uint8Array` or `ArrayBuffer`. See [parameter binding](/essentials#parameter-binding).

## Errors

Catch rejected promises around the operation you await. Use the point of failure to decide what to do next.

| Failure                                           | What to check                                                                                                                                 |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Duplicate database name or empty query            | The library checks these before sending the request to the worker. [Reuse an open connection](/troubleshooting#duplicate-open) or supply SQL. |
| SQLite syntax or constraint error                 | Check the SQL, schema and [bound values](/essentials#parameter-binding).                                                                      |
| Your transaction callback threw                   | Handle the error outside the callback and [verify the rollback](/transactions#rollback).                                                      |
| [Worker timeout](/troubleshooting#worker-timeout) | Check the stored result before retrying a write. The worker may still have completed it.                                                      |
