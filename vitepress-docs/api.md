---
description: Look up web-sqlite-js methods for opening a browser database, binding SQL parameters, reading rows, running transactions and closing a connection.
---

# API Reference

Use [Quick Start](/getting-started) to configure your app. Then pick a task below. The [first example](#opendb-filename-options) opens a database, creates a table and closes the connection.

## Method index {#dbinterface}

| Task                                | Method                                                |
| ----------------------------------- | ----------------------------------------------------- |
| Open a database                     | [`openDB`](#opendb-filename-options)                  |
| Change a table or its rows          | [`db.exec`](#db-exec-sql-params)                      |
| Get rows                            | [`db.query`](#db-query-t-sql-params)                  |
| Commit multiple operations together | [`db.transaction`](#db-transaction-fn)                |
| Release the connection              | [`db.close`](#db-close)                               |
| Discover open databases             | [`window.sqlite`](#window-sqlite)                     |
| Listen to log events                | [`db.onLog`](#db-onlog-callback)                      |
| Try a schema change                 | [`db.devTool.release`](#db-devtool-release-config)    |
| Remove development versions         | [`db.devTool.rollback`](#db-devtool-rollback-version) |

## openDB {#opendb-filename-options}

Open or create a database in the browser's [private file system](/storage).

`openDB(filename: string, options?: OpenDBOptions): Promise<DBInterface>`

| Parameter                                                                          | Meaning                                                                  |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| <span id="filename-string"></span>`filename`                                       | Required nonempty database name. The library adds `.sqlite3` if missing. |
| <span id="options-releases-releaseconfig-debug-boolean"></span>`options.releases?` | [ReleaseConfig](#releaseconfig) array, in ascending version order.       |
| `options.debug?`                                                                   | Boolean. Set to `true` for [console SQL logs](/debugging).               |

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

From version 2.3.1, read the current window's connections in the console or through [DevTools](/devtools). Both `openDB("users")` and `openDB("users.sqlite3")` use the key `users`. Only one of them can be open at a time in the same window. Each iframe has its own collection.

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

Awaiting the outer `db.query` or `db.exec` inside this callback can [stall the transaction](/troubleshooting#why-does-my-transaction-hang). The outer connection waits for the callback to finish.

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

## db.devTool {#db-devtool}

Use these methods to try a schema change on a **disposable copy**. They work independently of the [DevTools extension](/devtools).

::: warning Use the migration example for these two snippets
Start with the [migration module](/releases#usage) at `1.1.0` with no development versions. Paste both snippets below in order inside that module's `try` block, then run it once. Keep the same connection open through rollback. Rolling back **deletes all newer development copies and their data**.
:::

### db.devTool.release {#db-devtool-release-config}

Create a development copy, run the migration and switch to the copy.

`release(input: ReleaseConfig): Promise<void>`

| Parameter | Meaning                                                                              |
| --------- | ------------------------------------------------------------------------------------ |
| `input`   | A [release configuration](#releaseconfig) with a version higher than the active one. |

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

`rollback(version: string): Promise<void>`

| Parameter | Meaning                                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------------------------- |
| `version` | Existing target version at or above the latest release. Use `"default"` only if no numbered release has been applied. |

**Returns** a promise that resolves with no value after switching to the target.

**Errors** include invalid or missing versions and attempts to roll back below the latest release.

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

| Field          | Type               | Meaning                                                                               |
| -------------- | ------------------ | ------------------------------------------------------------------------------------- |
| `version`      | `string`           | Three numbers with no leading zeros, such as `1.1.0`. The name `default` is reserved. |
| `migrationSQL` | `string`           | Nonempty SQL to apply to the previous version.                                        |
| `seedSQL?`     | `string` or `null` | Optional SQL to populate data after the migration.                                    |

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
