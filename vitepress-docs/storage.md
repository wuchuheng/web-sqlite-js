---
description: Reopen a SQLite file after a page reload. Learn how the browser chooses a file and why changing ports can make a database look empty.
---

# Persistent storage {#local-storage}

You saved Alice in `quick-start` at `http://localhost:5173`. You run the same app at `http://localhost:4173` and `openDB("quick-start")` gives you an empty database. Where did Alice go?

The port changed. Your browser gives each **origin** its own storage. An origin includes the protocol, host and port. To find Alice again, return to `http://localhost:5173` in the same browser profile and reopen `quick-start`.

![Reopening on localhost port 5173 finds Alice while port 4173 uses separate storage.](/diagrams/storage.svg)

## Check persistence

You’ve seen Alice in [Quick Start](/getting-started#usage), edited a draft of her email and [imported two more contacts](/transactions). Which of those changes made it into the file?

::: details Starting here? Save the sample contact once
[Set up Vite and its two headers](/getting-started#setup-http-headers). Run this in `src/main.js` and look for Alice in the console.

<!--@include: ./.vitepress/FirstQuery.md-->

:::

Replace `src/main.js` with this module and reload the page at the address where you saved Alice. The query reads the existing table without recreating it or inserting Alice again.

```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  const contacts = await db.query(`
    SELECT username, email
    FROM users ORDER BY id
  `);
  console.log(contacts);
} finally {
  await db.close();
}
```

In the sample address book you’ll see one row.

```json
[
  {
    "username": "Alice",
    "email": "alice@example.com"
  }
]
```

After reopening, `users` refers to the saved table, `main.users`. Alice still has her original email because you edited and deleted only her [draft](/essentials#execute) in `temp.drafts`.

The import committed two more contacts to `temp.users`. That connection could read all three contacts, but closing it discarded the temporary table. The import left `main.users` unchanged.

If you see `no such table: users`, [check the origin and database name](/troubleshooting#missing-data) before creating anything.

## Where the data lives

The browser keeps each database in its [origin private file system (OPFS)](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system). The app can reopen the file by name. Another browser profile or device has its own storage.

::: details Find the files behind quick-start

- `quick-start/versions/0.0.0.sqlite3` holds the original tables and rows. [Migrations](/releases#opfs-layout) create a full copy for each new version.
- `quick-start/metadata.sqlite3` tracks version history and locks. Check the active version with [`await db.devTool.getInfo()`](/api/get-info) on an open connection.

:::

## How the Web Worker runs SQL {#web-worker}

Your page calls `db.exec` or `db.query` and receives a promise. A Web Worker runs SQLite and accesses the files. When the work finishes, the worker sends the result back to your page.

Operations on one connection run in order. Large results still use memory, so select only the rows and columns you need.

## Retention limits

Closing a tab leaves the database in place. **Clearing site data removes it.** [Storage limits and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) and private browsing policies can also affect retention.

If you want the app to open offline, make its HTML, scripts and other assets available offline too.

Taking the address book to another computer? [Download and verify a backup](/backup) before clearing any site data. Save the metadata and any other versions separately if you need them.
