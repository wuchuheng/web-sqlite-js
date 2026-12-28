---
description: Learn where SQLite stores files in browser OPFS, how to verify data after a reload and when browser storage can be cleared.
---

# Persistent storage {#local-storage}

After you close a database, you can open it again and read the rows you saved. The browser keeps the files for the site in the current browser profile.

## Where the data lives

[Quick Start](/getting-started#usage) uses `web-sqlite-js@2.6.0`. The call `openDB("quick-start")` creates or opens the `quick-start/` directory in the browser's [origin private file system (OPFS)](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system).

- `quick-start/versions/0.0.0.sqlite3` holds the initial tables and rows. [Migrations](/releases#opfs-layout) create a full copy for each new version.
- `quick-start/metadata.sqlite3` tracks the version history and locks. To check the active version, call [`await db.devTool.getInfo()`](/api#beta-inspection) before closing the connection.

::: warning Upgrading from an earlier build
The old `quick-start.sqlite3/` directory stays on disk. Since 2.4.0-beta.1, Web SQLite opens a separate directory without importing existing rows. [Back up your data before switching](/releases#version-files).
:::

An **origin** includes the protocol, host and port. If you save Alice on `http://localhost:5173`, reopen that exact address to find her. A preview on `http://localhost:4173` uses separate storage even though the database name is the same.

![Reopening on localhost port 5173 finds Alice while port 4173 uses separate storage](/diagrams/storage.svg)

## Check persistence

1. Run the [Quick Start module](/getting-started#usage) once and check that the console shows Alice.
2. In the same project, replace the entry module with the code below. It reads the row without creating the table or inserting data.
3. Reload the original URL in the same browser profile.

```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  console.log(await db.query("SELECT username FROM users WHERE id = ?", [1]));
} finally {
  await db.close();
}
```

You should still see `[{ username: "Alice" }]`. If you see `no such table: users`, [check the origin and database name](/troubleshooting#missing-data).

![Closing the connection keeps the database file. Reopening the same database lets you read Alice again.](/diagrams/lifecycle.svg)

The [CRUD exercise](/essentials#execute) uses `CREATE TEMP TABLE` so each run starts fresh. Temporary tables disappear when their connection closes. Use `CREATE TABLE` for rows you need after a reload.

## How the Web Worker runs SQL {#web-worker}

1. Your page calls `db.exec` or `db.query` and receives a promise.
2. A Web Worker runs SQLite compiled to WebAssembly, keeping SQL execution off the page's main thread.
3. SQLite reads or writes the local files as needed. The worker sends the result back to your page.

Operations on one connection run in order. Large results still use memory, so select the columns and rows you need.

## Retention limits

To save the current database outside the browser, call [`await db.download()`](/api#db-download) from a button while the connection is open. To work with the snapshot as a `File`, use [`await db.export()`](/api#db-export). Both capture only the active main database. Save the metadata and older versions separately if you need them.

Clearing site data removes local databases. [Browser storage limits and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) and private browsing policies can also affect retention.

Keep a separate backup of important data. The library does not sync files across devices. Offline access to the app itself depends on how you serve its HTML, scripts and other assets.
