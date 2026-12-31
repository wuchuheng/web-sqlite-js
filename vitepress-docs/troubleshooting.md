---
description: Fix SharedArrayBuffer, OPFS, duplicate database and worker errors. Learn why local SQLite data might be missing after a reload.
---

# Troubleshooting and FAQ

Start with what you saw. Run each check on the page where the problem occurred.

| What happened?                                    | Where to start                                                         |
| ------------------------------------------------- | ---------------------------------------------------------------------- |
| Works on localhost, fails after deployment        | [Page isolation](#sharedarraybuffer)                                   |
| The error says the database is already open       | [Duplicate connection](#duplicate-open)                                |
| Isolation is enabled, but the database won't open | [File access](#storage)                                                |
| A write timed out                                 | Stop retries and [check whether the write succeeded](#worker-timeout). |
| Rows disappeared after a reload or upgrade        | [Check the origin and active database](#missing-data).                 |
| The error mentions a version or SQL mismatch      | [Migration history](#migrations)                                       |
| A transaction never finishes                      | [The callback's connection](#why-does-my-transaction-hang)             |

## SharedArrayBuffer is not enabled {#sharedarraybuffer}

Open the console and enter `window.crossOriginIsolated`. If you get `false`, start with the page and its headers. If you get `true`, skip to step 4.

![Check the secure context, page isolation, shared memory and Atomics, then OPFS access. Write a row, close the database and reopen it to verify the row is still there.](/diagrams/isolation.svg)

1. Run `window.isSecureContext` in the console. If it is `false`, use HTTPS or localhost.
2. [Inspect the final HTML response](/deployment#verify). Check for [both HTTP headers](/deployment#headers). After changing them, restart or redeploy your app and reload the page. Check `window.crossOriginIsolated` again.
3. If the headers look correct but isolation is still off, open the page directly outside any iframe. Check whether a proxy, cached response or [Permissions Policy](https://developer.mozilla.org/en-US/docs/Web/API/Window/crossOriginIsolated) affects the page.
4. Once the page is isolated, check that `sharedMemory` and `atomics` are both `true` in the [browser checks](/browser-compatibility). If either is `false`, try a current browser in a regular profile.
5. [Check access to OPFS](#storage), then [write a row](/getting-started#usage) on that device. Close and reopen the database and read the row without inserting it again.

## OPFS storage is unavailable {#storage}

In the page's developer console, try opening its storage directory.

```js
await navigator.storage.getDirectory();
```

The expected result is a `FileSystemDirectoryHandle` for the site's private storage.

- **`getDirectory` is missing** — This browser environment does not expose OPFS. Try a different browser or profile. Changing the response headers alone cannot add a missing storage API.
- **The call fails** — Check site storage permissions and test with a regular browser profile.
- **The directory opens but the database fails** — Close other tabs using that database and retry. The [dedicated worker](/browser-compatibility#required-web-apis) still needs to open the file with a synchronous access handle. Only a dedicated worker can call `createSyncAccessHandle()`, so checking for it in the page console can be misleading.
- **The directory is already in use or incomplete** — Check the name and [directory layout](/releases#opfs-layout). Preserve your files and try a fresh database name for testing.
- **There is a quota error** — Check [browser storage limits](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Each new migration makes a full copy, so an upgrade may need more space than an ordinary write.

## Database is already open {#duplicate-open}

`DatabaseAlreadyOpenError` means this window is opening, using or closing a connection with that name. The names `notes` and `notes.sqlite3` refer to the same database.

- **Opening** — Share the pending `openDB` promise. The name is already reserved even though the connection isn’t listed yet.
- **Open** — Reuse the app’s existing connection. You can find it in [`window.sqlite`](/api#window-sqlite) unless another script owns that property. If you need a new connection, await `db.close()` before reopening.
- **Closing** — Wait for the pending `db.close()` to finish before reopening.

In a component, check for a second open during a re-render or hot reload. A [framework provider](/frameworks/#adapters) can share one connection with all its children.

## SQLite worker did not respond {#worker-timeout}

**Pause automatic retries.** After a timeout, the library stops the worker and rejects pending requests. A pending write may already have committed.

Save the error and the operation you attempted. [Reopen the same database](/opening) and check any pending writes before retrying them.

- **Write** — Look up the affected row by ID. To check Alice’s insert in [Quick Start](/getting-started#usage), run `SELECT username FROM users WHERE id = 1`. If the intended change is present, skip the retry. If the result is unclear, preserve the data and investigate before repeating the write.
- **Large read** — Try fewer columns or a smaller batch of rows.

An ordinary query or write has a five-second worker timeout. If a transaction callback stalls without a worker timeout, check [how it uses the connection](#why-does-my-transaction-hang).

## My data is missing {#missing-data}

::: warning Keep the original files
Clearing site data removes local databases. Save a backup of any data you can still access before changing storage settings.
:::

1. Run `location.origin` and compare it with the original session. A Vite dev app on port 5173 and a preview on port 4173 use [separate storage](/storage).
2. Check the browser profile and exact database name. Opening a new name creates a new database. On this site, the [practice database](/#practice) (`local-demo`) is separate from the automatic demo (`local-playback`).
3. Check the active [version and mode](/api/get-info) with `await db.devTool.getInfo()`. A [development copy](/versions) stays active after a reload.
4. [Inspect the table](/devtools) while the connection is open. If the row exists there, [check the values sent to the query](/debugging). A temporary table disappears when you close the connection.

## A migration failed {#migrations}

Keep the database files and check the error against your `releases` array. If a migration statement fails, the library rolls back the metadata for the entire [batch of migrations](/releases#behavior-notes). A file from an earlier step in that batch can remain even though the batch failed.

- **Development version is active** — Reopen using the previous release list. [Save your development data and roll back the copy](/versions) before adding the new release.
- **0.0.0 is reserved** — Choose a first version of `0.0.1` or higher.
- **Missing release config** — Restore previously shipped entries in the `releases` array.
- **Migration or seed SQL mismatch** — Restore the original statements, then append a new version for your changes.
- **Invalid or duplicate version** — Use unique, increasing versions such as `1.0.0` and `1.1.0`.
- **Release operation already in progress** — Let the other upgrade finish before opening this database again.
- **An error in new SQL** — Reproduce the failing step on a disposable database with the same earlier versions. Check table and column names.

Compare your code with the [migration example](/releases#usage). Test upgrades on a separate database before deploying them.

## FAQ

### Do I need a database server?

No. SQLite runs in a worker in the browser. Your app still needs a web server or static host that can send the [isolation headers](/deployment).

### Does closing a connection erase my data?

Saved tables stay in [browser storage](/storage) subject to the browser's retention policies. Temporary tables disappear when you close the connection.

### Can I share a database across devices?

The library stores a local copy per site and browser profile. To share data across devices, your app needs its own transfer or synchronization mechanism.

### Why does my transaction hang?

Inside the callback, use `tx.exec` and `tx.query`. The outer `db` queues work until the callback finishes. If the callback awaits `db.exec` or `db.query`, each waits for the other. [See a working transaction](/transactions#commit).
