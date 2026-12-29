---
description: Fix SharedArrayBuffer, OPFS, duplicate database and worker errors. Learn why local SQLite data might be missing after a reload.
---

# Troubleshooting and FAQ

Find the symptom below, then run the checks on the page where your app failed.

| What happened?                                    | Where to start                                                         |
| ------------------------------------------------- | ---------------------------------------------------------------------- |
| Works on localhost, fails after deployment        | [Page isolation](#sharedarraybuffer)                                   |
| Isolation is enabled, but the database won't open | [File access](#storage) or [duplicate connection](#duplicate-open)     |
| A write timed out                                 | Stop retries and [check whether the write succeeded](#worker-timeout). |
| Rows disappeared after a reload or upgrade        | Keep the files and [compare the old and new origins](#missing-data).   |
| The error mentions a version or SQL mismatch      | [Migration history](#migrations)                                       |
| A transaction never finishes                      | [The callback's connection](#why-does-my-transaction-hang)             |

## SharedArrayBuffer is not enabled {#sharedarraybuffer}

Open your app’s browser console. Start at the first failing check. An isolated page can still lack permission to open a file.

![Check the secure context, page isolation, shared memory and Atomics, then OPFS access and a real database operation.](/diagrams/isolation.svg)

1. Run `window.isSecureContext` in the console. If it is `false`, use HTTPS or localhost.
2. Run `window.crossOriginIsolated`. If it is `false`, [inspect the final HTML response](/deployment#verify). Look for `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. [Configure your server](/deployment), restart or redeploy and reload the page.
3. If the headers look correct but isolation is still off, open the page directly outside any iframe. Check whether a proxy, cached response or [Permissions Policy](https://developer.mozilla.org/en-US/docs/Web/API/Window/crossOriginIsolated) affects the page.
4. Run the [browser checks](/browser-compatibility). Verify that `sharedMemory` and `atomics` are both `true`. If either is missing in an isolated page, test a current browser in a regular profile.
5. [Check access to OPFS](#storage), then [write and read a row](/getting-started#usage) on that device.

## OPFS storage is unavailable {#storage}

In the page's developer console, try opening its storage directory.

```js
await navigator.storage.getDirectory();
```

The expected result is a `FileSystemDirectoryHandle` for the site's private storage.

- **`getDirectory` is missing** — This browser environment does not expose OPFS. Try a different browser or profile. Changing the response headers alone cannot add a missing storage API.
- **The call fails** — Check site storage permissions and test with a regular browser profile.
- **The directory opens but the database fails** — The worker still needs a handle to the file. Close other tabs using that database and retry. Check the [worker requirements](/browser-compatibility#required-web-apis).
- **The directory is already in use or incomplete** — Check the name and [directory layout](/releases#opfs-layout). The library removes one trailing `.sqlite3`, so `users.sqlite3.sqlite3` can point at an older `users.sqlite3/` directory. Preserve the existing files and choose a fresh name for a test.
- **There is a quota error** — Check [browser storage limits](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Each new migration makes a full copy, so an upgrade may need more space than an ordinary write.

## Database is already open {#duplicate-open}

`DatabaseAlreadyOpenError` means this window is opening, using or closing a connection with that name. The names `notes` and `notes.sqlite3` refer to the same database.

Check [`window.sqlite`](/api#window-sqlite) for open connections. Reuse the existing connection or share the promise if it’s still opening. If you need a new connection, await `db.close()` before reopening.

In a component, check for a second open during a re-render or hot reload. A [framework provider](/frameworks/#adapters) can share one connection with all its children.

## SQLite worker did not respond {#worker-timeout}

**Stop automatic retries.** A timeout rejects the promise without cancelling the SQL. A write may have succeeded even if the caller never received a result.

1. Save the error and the operation you attempted.
2. Once the database responds again, query the affected row using a stable identifier. For example, if you tried to insert Alice with ID `1` in [Quick Start](/getting-started#usage), run `SELECT username FROM users WHERE id = 1` on that same database.
3. If the intended change is present, skip the retry. If the result is unclear, preserve the data and investigate before repeating a write. For a large read, try fewer columns or a smaller batch of rows.

The default wait for an individual worker response is five seconds. If a transaction callback stalls without a worker timeout, check [how it uses the connection](#why-does-my-transaction-hang).

## My data is missing {#missing-data}

::: warning Keep the original files
Clearing site data removes local databases. Save a backup of any data you can still access before changing storage settings.
:::

1. Run `location.origin` and compare it with the original session. A Vite dev app on port 5173 and a preview on port 4173 use [separate storage](/storage).
2. Check the browser profile and exact database name. Opening a new name creates a new database. On this site, the [practice database](/#practice) (`local-demo`) is separate from the automatic demo (`local-playback`).
3. If the rows disappeared after an upgrade, [compare the storage directories](/releases#version-files). Use the original app and library to access the old rows.
4. Check the active [version and mode](/api/get-info) with `await db.devTool.getInfo()`. A development copy stays active after a reload. [Inspect the table](/devtools) before running more writes. An empty DevTools panel can simply mean the connection closed.

## A migration failed {#migrations}

- **Development version is active** — Reopen using the previous release list. [Save any needed data and roll back the development copy](/releases#ship-a-migration) before adding the new release.
- **0.0.0 is reserved** — Choose a first version of `0.0.1` or higher. [Check the new storage location](/releases#version-files) if you expected data from an earlier build.
- **Missing release config** — Restore previously shipped entries in the `releases` array.
- **Migration or seed SQL mismatch** — Restore the original statements, then append a new version for your changes.
- **Invalid or duplicate version** — Use unique, increasing versions such as `1.0.0` and `1.1.0`.
- **Release operation already in progress** — Let the other upgrade finish before opening this database again.
- **An error in new SQL** — Reproduce the failing step on a disposable database with the same earlier versions. Check table and column names. A leftover file alone cannot confirm that a [batch of migrations](/releases#behavior-notes) succeeded.

Compare your code with the [migration example](/releases#usage). Test upgrades on a separate database before deploying them.

## FAQ

### Do I need a database server?

No. SQLite runs in a worker in the browser. Your app still needs a web server or static host that can send the [isolation headers](/deployment).

### Does closing a connection erase my data?

No. Closing lets you reopen the database later. Files stay in [browser storage](/storage) subject to the browser's retention policies.

### Can I share a database across devices?

The library stores a local copy per site and browser profile. To share data across devices, your app needs its own transfer or synchronization mechanism.

### Why does my transaction hang?

Inside the callback, use `tx.exec` and `tx.query`. Work submitted to the outer `db` waits for that transaction to finish. [See a working transaction](/transactions#commit).
