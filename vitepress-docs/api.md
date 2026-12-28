---
description: Look up web-sqlite-js methods for opening a browser database, binding SQL parameters, reading rows, running transactions and downloading database snapshots.
---

# API Reference

Choose a task to see a signature, a runnable module and failure cases. These examples use the [2.6.1 core package](/getting-started) and run in the browser.

## Method index {#dbinterface}

| Task                                                                                                                                                             | Method                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| <span id="opendb-filename-options"></span><span id="filename-string"></span><span id="options-releases-releaseconfig-debug-boolean"></span>Open a local database | [`openDB`](/api/open-db)             |
| <span id="db-exec-sql-params"></span>Change a table or its rows                                                                                                  | [`db.exec`](/api/exec)               |
| <span id="db-query-t-sql-params"></span>Read rows                                                                                                                | [`db.query`](/api/query)             |
| <span id="db-transaction-fn"></span>Commit operations together                                                                                                   | [`db.transaction`](/api/transaction) |
| <span id="db-export"></span>Get a SQLite file                                                                                                                    | [`db.export`](/api/export)           |
| <span id="db-download"></span>Request a download                                                                                                                 | [`db.download`](/api/download)       |
| <span id="db-close"></span>Release a connection                                                                                                                  | [`db.close`](/api/close)             |
| <span id="db-onlog-callback"></span>Listen for SQL logs                                                                                                          | [`db.onLog`](/api/on-log)            |
| <span id="db-onchange-callback"></span>Listen for commits                                                                                                        | [`db.onChange`](/api/on-change)      |

## Developer tools {#db-devtool}

These methods work without the [Chrome extension](/devtools). Development versions are persistent copies. Read about [release and dev modes](/releases#release-and-dev) before changing a schema.

| Task                                                                    | Method                                        |
| ----------------------------------------------------------------------- | --------------------------------------------- |
| <span id="db-devtool-execute"></span>Inspect ordered results            | [`db.devTool.execute`](/api/execute)          |
| <span id="db-devtool-open-cursor"></span>Stream a read-only query       | [`db.devTool.openCursor`](/api/open-cursor)   |
| <span id="beta-inspection"></span>Identify the active version           | [`db.devTool.getInfo`](/api/get-info)         |
| Read the migration history                                              | [`db.devTool.getReleases`](/api/get-releases) |
| Test seed SQL safely                                                    | [`db.devTool.previewSeed`](/api/preview-seed) |
| <span id="db-devtool-release-config"></span>Try a schema change         | [`db.devTool.release`](/api/release)          |
| <span id="db-devtool-rollback-version"></span>Remove development copies | [`db.devTool.rollback`](/api/rollback)        |

[Discover connections in this window](#window-sqlite) · [Migration fields](#releaseconfig) · [SQL parameters](#sql-parameters) · [Errors](#errors)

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
