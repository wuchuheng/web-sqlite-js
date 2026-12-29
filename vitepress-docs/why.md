---
description: Try a local SQLite notebook in your browser. See how Web SQLite saves related rows and decide whether browser storage fits your app.
---

# Why Web SQLite?

Web SQLite is a JavaScript and TypeScript library for running SQLite in the browser. Use it when your app needs to save data on this device and ask questions about it with SQL.

Imagine you’re building a field notebook. Each notebook can hold many observations. When someone opens the app tomorrow, how will they find each observation under the right name?

Try it here. Enter `Coast` under **Notebook** and `High tide` under **Note**. Choose **Save**, then **Reload**.

<LiveExample src="/labs/cdn-books.html" name="A notebook saved in this browser" />

The form starts empty again. **Coast · High tide** is still in the list.

The first time you save a note under a new name, one [transaction](/transactions) saves the notebook and its first note together. When the page reopens, a single SQL query matches each note to its notebook by ID.

::: details See the query that rebuilt the list

```sql
SELECT b.name, n.body
FROM notebooks AS b
LEFT JOIN notes AS n
  ON n.notebook_id = b.id
ORDER BY b.id, n.id
```

Save another note under `Coast`. Both notes share a notebook ID, so the same query finds both. [Explore the two tables and the form’s source code](/blog/cdn-relational).

:::

## Will it work for my app?

The library bundles SQLite with the worker that runs your queries. You can host the app as static files if your host can [send two HTTP headers](/deployment) over HTTPS. Your users can save and retrieve notes without a database server.

The database belongs to [this site in this browser profile](/storage). If a colleague opens the app on another device, they’ll see their own notebook. A shared team notebook needs a way to sync the data.

[Save your first row in your own project](/getting-started) or [build the notes app one step at a time](/tutorials/steps).

## Which storage option fits?

If you only need to look up a record by its key, a browser API may be enough. If you need joins like the one above, choosing SQLite also means deciding where the file will live between visits.

::: details Compare storage and hosting options

| Option                                                                                      | What you need to set up                                                                                                                                                         |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web SQLite**                                                                              | Set the isolation headers. Open a named database and the library manages the worker and [local files](/storage).                                                                |
| [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) | Define object stores, keys and indexes with the browser’s built-in API. No isolation headers required.                                                                          |
| [sql.js](https://github.com/sql-js/sql.js)                                                  | Load SQLite into memory. To keep the database across reloads, export the bytes, save them and load them again.                                                                  |
| [SQLite Wasm](https://sqlite.org/wasm/doc/trunk/persistence.md)                             | Choose a storage backend. For local files, run SQLite in a worker. The `opfs` backend needs isolation. `opfs-sahpool` works without those headers and limits concurrent access. |
| [SQLocal](https://sqlocal.dev/guide/setup)                                                  | Set up the Vite plugin and configure isolation headers for persistent storage. You can [check which storage type is active](https://sqlocal.dev/api/getdatabaseinfo).           |

:::

## Changing the schema {#who-handles-changes-and-recovery}

Suppose you add a weather field next month. Write a [migration](/releases) once. The next time each user opens the app, Web SQLite applies the change to a copy of their database. You can check the new column in [Chrome DevTools](/devtools) or [query the connection](/api#window-sqlite).

::: details Compare migration and recovery workflows

- **IndexedDB** supports schema changes in the upgrade event. Inspect records in [Chrome’s Application panel](https://developer.chrome.com/docs/devtools/storage/indexeddb) and choose a format for exporting and restoring them.
- **sql.js** lets you run upgrade SQL in memory and [import and export database bytes](https://github.com/sql-js/sql.js#usage).
- **SQLite Wasm** gives you direct control over the [SQLite API](https://sqlite.org/wasm/doc/trunk/api-index.md). Plan migrations in your app and use the chosen backend’s file handling facilities.
- **SQLocal** integrates with [Drizzle](https://sqlocal.dev/drizzle/setup) and [Kysely](https://sqlocal.dev/kysely/setup). You can [get](https://sqlocal.dev/api/getdatabasefile) or [replace](https://sqlocal.dev/api/overwritedatabasefile) the database file.

:::

## Keeping a backup {#before-you-commit-to-local-storage}

A reload keeps your notes. Clearing site data or browser eviction can remove them. If the notes matter, plan a way to recover them before collecting real data.

You can [download a SQLite file](/tutorials/backup) and open it with another SQLite reader. The file contains the current main database. Migration history and attached databases stay behind. Web SQLite has no built-in restore method, so test your recovery process on a disposable copy.
