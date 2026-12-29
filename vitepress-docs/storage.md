---
description: Learn where SQLite stores files in browser OPFS, how to verify data after a reload and when browser storage can be cleared.
---

# Persistent storage {#local-storage}

You saved Alice’s contact at `http://localhost:5173`. At `http://localhost:4173`, the same app opens an empty database. Where did Alice go?

The port changed. Your browser gives each **origin** its own storage. An origin includes the protocol, host **and port**. Go back to the original address in the same browser profile to read the file you saved.

![Reopening on localhost port 5173 finds Alice while port 4173 uses separate storage](/diagrams/storage.svg)

## Check persistence

Run the [JavaScript Quick Start](/getting-started?setup=vanilla#usage) once. When you see Alice in the console, replace the entry module with the code below and reload the page.

```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  console.log(await db.query("SELECT username FROM users WHERE id = ?", [1]));
} finally {
  await db.close();
}
```

Look for `[{ username: "Alice" }]`. The new code can only read the row. It has no insert that could recreate it.

![Closing the connection keeps the database file. Reopening the same database lets you read Alice again.](/diagrams/lifecycle.svg)

If you see `no such table: users`, [check the origin and database name](/troubleshooting#missing-data) before creating anything.

The [CRUD exercise](/essentials#execute) uses `CREATE TEMP TABLE` so each run starts fresh. Temporary tables disappear when their connection closes. Use `CREATE TABLE` for rows you need after a reload.

## Where the data lives

`openDB("quick-start")` creates or opens the `quick-start/` directory in the browser’s [origin private file system (OPFS)](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system).

- `quick-start/versions/0.0.0.sqlite3` holds the initial tables and rows. [Migrations](/releases#opfs-layout) create a full copy for each new version.
- `quick-start/metadata.sqlite3` tracks the version history and locks. To check the active version, call [`await db.devTool.getInfo()`](/api/get-info) before closing the connection.

If you see a directory named `quick-start.sqlite3/` instead, [back up the older database before upgrading](/releases#version-files).

## How the Web Worker runs SQL {#web-worker}

1. Your page calls `db.exec` or `db.query` and receives a promise.
2. A Web Worker runs SQLite compiled to WebAssembly, keeping SQL execution off the page's main thread.
3. SQLite reads or writes the local files as needed. The worker sends the result back to your page.

Operations on one connection run in order. Large results still use memory, so select the columns and rows you need.

## Retention limits

Closing a tab leaves the file in place. Clearing site data removes it. [Browser storage limits and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) and private browsing policies can also affect retention.

Keep a separate backup of important data. With the connection open, call [`await db.download()`](/api/download) from a button or use [`await db.export()`](/api/export) to get a `File`. Both capture only the active main database. Save the metadata and older versions separately if you need them.

The library does not sync files across devices. To let users open the app offline, you also need to make its HTML, scripts and other assets available offline.
