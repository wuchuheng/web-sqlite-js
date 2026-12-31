---
description: Look up web-sqlite-js methods for opening a browser database, binding SQL parameters, reading rows, running transactions and downloading database snapshots.
---

# API Reference

Start with [`openDB`](/api/open-db) to open a file in the browser. Use [`db.exec`](/api/exec) to save a change and [`db.query`](/api/query) to read rows. Each method below has a runnable example.

Working in a component? Check the connection with `useDb()` in [React](/frameworks/react#db), [Vue](/frameworks/vue#db), [SolidJS](/frameworks/solid#db), [Svelte](/frameworks/svelte#db), [Next.js](/frameworks/next#db) or [Nuxt](/frameworks/nuxt#db). In Angular, inject [the `Sql` service](/frameworks/angular#provider).

## Method index {#dbinterface}

| Task                                                                                                                                                             | Method                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| <span id="opendb-filename-options"></span><span id="filename-string"></span><span id="options-releases-releaseconfig-debug-boolean"></span>Open a local database | [`openDB`](/api/open-db)             |
| <span id="db-exec-sql-params"></span>Change a table or its rows                                                                                                  | [`db.exec`](/api/exec)               |
| <span id="db-query-t-sql-params"></span>Read rows                                                                                                                | [`db.query`](/api/query)             |
| <span id="db-transaction-fn"></span>Commit operations together                                                                                                   | [`db.transaction`](/api/transaction) |
| <span id="db-export"></span>Get a SQLite snapshot as a browser `File` without downloading it                                                                     | [`db.export`](/api/export)           |
| <span id="db-download"></span>Request a browser download of a SQLite snapshot                                                                                    | [`db.download`](/api/download)       |
| <span id="db-close"></span>Release a connection                                                                                                                  | [`db.close`](/api/close)             |
| <span id="db-onlog-callback"></span>Listen for SQL logs                                                                                                          | [`db.onLog`](/api/on-log)            |
| <span id="db-onchange-callback"></span>Listen for commits                                                                                                        | [`db.onChange`](/api/on-change)      |

## Developer tools {#db-devtool}

These methods work without the [Chrome extension](/devtools). Writes through `db.devTool.execute` affect the live connection. Development versions are persistent copies. Read about [release and dev modes](/releases#release-and-dev) before changing a schema.

| Task                                                                                                   | Method                                        |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| <span id="db-devtool-execute"></span>Inspect columns in order, including duplicate names               | [`db.devTool.execute`](/api/execute)          |
| <span id="db-devtool-open-cursor"></span>Stream a read-only query                                      | [`db.devTool.openCursor`](/api/open-cursor)   |
| <span id="beta-inspection"></span>Identify the active version                                          | [`db.devTool.getInfo`](/api/get-info)         |
| Read the migration history                                                                             | [`db.devTool.getReleases`](/api/get-releases) |
| Test seed SQL on a disposable copy                                                                     | [`db.devTool.previewSeed`](/api/preview-seed) |
| <span id="db-devtool-release-config"></span>Apply a migration and switch to the new development copy   | [`db.devTool.release`](/api/release)          |
| <span id="db-devtool-rollback-version"></span>Reopen a version and delete all newer development copies | [`db.devTool.rollback`](/api/rollback)        |

[Discover connections in this window](#window-sqlite) · [Migration fields](#releaseconfig) · [SQL parameters](#sql-parameters) · [Errors](#errors)

## window.sqlite {#window-sqlite}

If another script already owns `window.sqlite`, Web SQLite leaves it untouched and skips the lifecycle events below. In that case, skip the console examples here. A key such as `users` could belong to the other script.

To see which databases are open, run this in the console of the window or iframe that opened them.

```js
Object.keys(window.sqlite ?? {});
```

Each iframe has its own collection. If the list is empty, check the console's frame selector or open [Web SQLite DevTools](/devtools). A closed database disappears from the list even when its file is still on disk.

`openDB("users")` and `openDB("users.sqlite3")` share the key `users`. Only one can open at a time in this window. The name is reserved during opening, appears in the list on success and becomes available again when the worker confirms close.

If you see `users`, try `await window.sqlite["users"].query("SELECT 1 AS ok")`. The collection is a read-only snapshot, but each value is a **live connection**. Writes and calls to `close()` affect the app.

::: details Track opens and closes
Listen on `window` for three events. You can subscribe before the first import.

- `web-sqlite:ready` fires once when the collection becomes available. Read `Object.keys(window.sqlite)` for the current names. The list can be empty.
- `web-sqlite:opened` fires after a successful open. Read the new connection at `window.sqlite[event.detail.dbName]`.
- `web-sqlite:closed` fires after a successful close. The removed key is `event.detail.dbName`.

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

:::

## ReleaseConfig {#releaseconfig}

Each entry in `options.releases` describes one [database migration](/releases). List versions in strictly increasing order.

| Field          | Type               | Meaning                                                                                             |
| -------------- | ------------------ | --------------------------------------------------------------------------------------------------- |
| `version`      | `string`           | Three numbers with no leading zeros, such as `1.1.0`. `0.0.0` is reserved for the initial database. |
| `migrationSQL` | `string`           | Nonempty SQL to run on a copy of the previous version.                                              |
| `seedSQL?`     | `string` or `null` | Optional SQL to populate data after the migration.                                                  |

## SQL parameters {#sql-parameters}

Choose the form of `SQLParams` that matches your SQL placeholders.

- For `?`, pass an array (`SqlValue[]`) in placeholder order.
- For named placeholders such as `$name`, pass an object (`Record<string, SqlValue>`) and keep the `$` in the key.

A `SqlValue` can be `null`, `number`, `string`, `boolean`, `bigint`, `Uint8Array` or `ArrayBuffer`. See [parameter binding](/essentials#parameter-binding).

## Errors

Catch rejected promises around the operation you await. The library rejects duplicate database names and empty queries before sending the request to the worker.

| Failure                                           | What to check                                                                                                           |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Duplicate database name                           | [Reuse an open connection](/troubleshooting#duplicate-open) or wait for it to close before opening the same name again. |
| Empty query                                       | Supply a nonempty SQL string.                                                                                           |
| SQLite syntax or constraint error                 | Check the SQL, schema and [bound values](/essentials#parameter-binding).                                                |
| Your transaction callback threw                   | Handle the error outside the callback and [verify the rollback](/transactions#rollback).                                |
| [Worker timeout](/troubleshooting#worker-timeout) | Check the stored result before retrying a write. The worker may still have completed it.                                |
