---
description: Compare Web SQLite, IndexedDB, sql.js, SQLite Wasm and SQLocal for browser storage. Check hosting, migrations and recovery before you choose.
---

# Why Web SQLite?

Choose Web SQLite if your app needs SQL joins and transactions, keeps data in the browser and can serve [two isolation headers](/deployment). One JavaScript file includes SQLite Wasm and its Worker. The app opens a named database and awaits queries.

Consider a field notebook. A researcher needs to list all the notes for each survey, close the tab and find yesterday's notes again. Later, a new app version needs to add a column without losing any observations. Web SQLite handles the local file and [versioned migrations](/releases). Sharing observations between researchers still needs a separate sync or server design.

[Try the Playground](/#practice) · [Build a notes app](/tutorials/notes) · [Check browser support](/browser-compatibility)

## Which storage option fits?

This comparison covers Web SQLite 2.6.1 and the linked documentation reviewed on 29 December 2026. It compares integration choices for the same notebook.

| Option                                                                                      | Where the notes live after a reload                                                                                                             | How SQL or storage work runs                                                                                                                  |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web SQLite**                                                                              | A [SQLite file in OPFS](/storage) per origin and browser profile.                                                                               | The library creates a Worker. Serve over HTTPS or localhost with COOP and COEP.                                                               |
| [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) | Browser-managed object stores, with keys and indexes you define.                                                                                | Asynchronous browser API available from the page or a Worker. No SQLite asset or isolation headers required.                                  |
| [sql.js](https://github.com/sql-js/sql.js)                                                  | Its in-memory database lasts for the session. To survive a reload, save the exported bytes and load them again.                                 | Load the Wasm asset. Run it on the page or use a Worker. The default in-memory build needs no isolation headers.                              |
| [SQLite Wasm](https://sqlite.org/wasm/doc/trunk/persistence.md)                             | Choose the storage backend. An in-memory database disappears on reload. OPFS persists locally.                                                  | Run SQLite in a Worker for OPFS. The `opfs` backend needs isolation. `opfs-sahpool` works without those headers and limits concurrent access. |
| [SQLocal](https://sqlocal.dev/guide/setup)                                                  | Its default OPFS path stores a local database. [Check the active storage type](https://sqlocal.dev/api/getdatabaseinfo) if OPFS is unavailable. | Includes a Worker and a Vite plugin. Configure isolation headers on the production host for OPFS.                                             |

## Who handles changes and recovery?

- **Web SQLite** copies the previous version and applies each migration on that copy. Inspect the active tables with [Chrome DevTools](/devtools) or [query the connection](/api#window-sqlite). [Export](/api/export) captures the current main database. A snapshot excludes migration history and attachments. Version 2.6.1 has no public restore method.
- **IndexedDB** fits lookups by key or index. Handle schema changes in the upgrade event, inspect records in [Chrome's Application panel](https://developer.chrome.com/docs/devtools/storage/indexeddb) and choose your own format for exporting and restoring records.
- **sql.js** fits a viewer that opens an existing SQLite file. Inspect query results in JavaScript, run your own upgrade SQL and use the [import and export examples](https://github.com/sql-js/sql.js#usage) to move a database between memory and a file.
- **SQLite Wasm** gives you direct control over the [SQLite API](https://sqlite.org/wasm/doc/trunk/api-index.md) and file handling. Plan schema changes in your app. Inspect queries in the Worker and use the chosen storage backend's import and export facilities.
- **SQLocal** offers [Drizzle](https://sqlocal.dev/drizzle/setup) and [Kysely](https://sqlocal.dev/kysely/setup) integrations. Use your query builder for schema changes, inspect SQL with its logging tools and use SQLocal to [get](https://sqlocal.dev/api/getdatabasefile) or [replace](https://sqlocal.dev/api/overwritedatabasefile) the database file.

## Before you commit to local storage

Clearing site data or browser eviction can remove local files. Changing the host or port also changes which files the app can see. If losing a notebook would be unacceptable, test your backup and recovery procedure on a disposable copy before collecting real data.

Start with [the reload experiment](/blog/sqlite-after-reload) to see how an automatic insert can hide data loss. Then [check two snapshots](/tutorials/backup) to see what a downloaded file actually contains.
