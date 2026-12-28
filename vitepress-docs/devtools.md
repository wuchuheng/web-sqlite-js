---
description: Inspect local SQLite tables, run SQL and follow changes in Chrome with the Web SQLite DevTools extension.
---

# Web SQLite DevTools

Use the Chrome extension to compare what your app shows with the rows stored in SQLite. This walkthrough uses the homepage **Playground** so you can inspect a real database without setting up a project.

The extension is optional. You can also inspect a connection in the page console or use [`db.devTool`](/api#db-devtool) to try schema changes.

## Load the Chrome extension

This walkthrough uses the [unpacked Web SQLite DevTools 2.0.1](https://github.com/wuchuheng/web-sqlite-js-devtools#readme) with the [Playground](/#playground), which runs `web-sqlite-js@2.6.0`. The [Chrome Web Store build](https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh) may have different controls. Enable one copy of the extension at a time. The launcher uses `build/` and the Vite development server writes to `build-dev/`.

If you run `./start-chromuim.sh` from the extension checkout, Chromium opens the practice page directly. If it reuses an existing process for that profile, reload the extension in `chrome://extensions`, then close and reopen DevTools. Opening **SQLite** tries to restore a missing page connection once. If the connection is still missing, check site access and reload the inspected page.

Open **Settings** with **Ctrl+/** or **⌘+/**. **About** shows the extension version. Use the sun or moon button to switch themes. The panel remembers your choice.

**Open databases** shows each connection's current version and the size of its active SQLite file. The creation time comes from the initial version in the local release history. Historical copies and metadata are excluded from the size.

## Inspect a table

1. In the [Playground](/#playground), choose **Try it live**. If you already see **Replay demo**, you are in practice mode.
2. Open Chrome DevTools, choose **SQLite** and select `local-demo`. The header shows **Current migration**, the **web-sqlite-js** library used by the selected connection and its **SQLite** engine version. Open **Tables** and select **users**. In a narrow panel, use the database and object pickers at the top.
3. In the Playground, enter the statement below if needed and choose **Run SQL** once. After the write commits, look for Sam in the SQLite panel. The ID and row count depend on your previous inserts.

```sql
INSERT INTO users (username, email) VALUES ('Sam', 'sam@example.com');
```

![The SQLite panel shows foo, bar and Sam in the users table of local-demo.](/web-sqlite-devtools.png)

Use **Query** to check your own result. Press **Ctrl+Enter** or **⌘+Enter** to run the editor text or just the selected SQL.

```sql
SELECT id, username, email FROM users WHERE username = 'Sam';
```

Choose **Format** to indent the selected SQL or the whole script when nothing is selected. Formatting leaves the database untouched. Press **Ctrl+Z** or **⌘+Z** to undo the edit.

**Query runs on the application's connection.** Writes affect its data. Open **Log** to see highlighted SQL. Expand an entry to inspect the full statement and any bound values. Use **All versions** to filter by migration version. **Open in editor** loads the selected statement for review without running it.

## Work with large results

**Tables** requests 50 rows at a time by default, up to 500. Larger pages and wide tables mount only the visible region and a small buffer. Choose a column and operator to filter in SQLite. Exact comparisons can use an index. **Contains** searches text and can scan the table. **Refresh** discards the cached total. The tree and object list show up to 100 objects per category at once. Search covers every page.

**Run SQL** executes once on the live connection. The panel shows up to 10,000 rows, 100 per page. An 8 MiB value budget can also truncate a live result. If the result says **Truncated**, copying and downloading include only that partial result. Avoid rerunning a write.

The panel also offers three ways to inspect expensive queries when the connected library supports them.

- **Stream rows** starts a new read-only snapshot of main for one statement. Scroll while rows arrive. The column order and values stay fixed even if the app changes. **Copy visible** includes the visible rows. CSV and JSON use the complete captured result after the last batch. The panel keeps encoded batches in temporary Blobs. The SQLite worker needs memory for a database copy. A row larger than 2 MiB requires selecting smaller fields.
- **Explain** shows the SQLite query plan for a read-only statement. Look for `SEARCH` and the index name when checking a filter.
- **Stop** asks SQLite to interrupt work. Wait for confirmation. Earlier commits can survive an interruption. Check the result before deciding whether to repeat a write.

**Log** retains the latest 500 entries by default. Choose 100, 500, 1,000 or 5,000. Pause freezes the visible entries while the buffer continues to receive events. Export JSON saves matching entries in display order. Binary bindings above 1 KiB show their byte count. Treat logs and exports as sensitive.

## Review a change

In **Tables**, inspect indexes, constraints, triggers and foreign keys under **Schema**. Choose **Add row** or edit a value, then review the generated SQL and parameters before applying the change. Deleting also requires confirmation. A changed row or schema requires a new review. An ordinary table without a primary key supports inserts only. Views and rows with omitted BLOBs are read-only. The panel limits binary data to 4 MiB per page and 64 KiB per cell. Use **Export** to keep the original bytes.

In **Migrations → Compare schema**, choose two versions to compare their stored DDL. Added, removed and changed objects include tables, indexes, triggers and views. Renames appear as a removal and an addition. Formatting changes can affect the comparison. The current migration and application data stay unchanged.

## Create, preview or roll back a change {#version-tools}

To inspect a real migration, open the [automatic demo](/#playground), choose **Pause**, then select **local-playback → Migrations → 1.0.0** in the SQLite panel. **Migration SQL** creates the users table. **Seed SQL** supplies the sample rows. Switch to **Config** to copy the recorded `ReleaseConfig`. Selecting an older entry leaves the **Current** marker on the live version.

The **Created** time beside a version's file path shows when this browser recorded that version. Hover for the exact UTC timestamp. The panel reads these times from a read-only copy of the metadata file. A dash means the time is unavailable, for example when the file exceeds the 32 MiB automatic metadata limit.

![Migration and seed SQL for local-playback version 1.0.0](/web-sqlite-migrations.png)

You can also read a specific version's original statements in the page console while automatic playback is paused.

```js
const playback = window.sqlite["local-playback"];
const versions = await playback.devTool.getReleases();
const migration = versions.find((entry) => entry.version === "1.0.0");
console.log(migration?.migrationSQL, migration?.seedSQL);
```

Choose **Try it live** to switch to the practice database, `local-demo`. It starts at `0.0.0` with zero migrations. Ordinary SQL can create tables and insert rows without recording a migration. To see the current table definition, open **Tables → users → DDL**.

Use the **Development tools** wrench in **Migrations** to work with the active database.

| Action           | What happens                                                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **New version**  | Enter a higher version, migration SQL and optionally a seed. Choose **Review changes**, then **Create and switch** to move the app to a persistent `dev` copy.                      |
| **Seed preview** | Choose **Preview seed** to run only the supplied SQL on an in-memory copy of the current database. The preview skips your migration draft and leaves the app and history unchanged. |
| **Roll back**    | When the current version is `dev`, choose a target, select **Review rollback** and then **Confirm rollback**. This deletes every newer development copy and its data.               |

For example, in **Seed preview**, try `UPDATE users SET username = 'Test' WHERE username = 'Sam'`. Run the query above again. Sam should still be there.

A development copy stays active across reloads. To ship a tested change, return to the latest formal release and add the migration to the app's `releases` list. See [how the two modes work](/releases#release-and-dev) and [how to ship a tested change](/releases#ship-a-migration).

## Inspect the live connection

In the practice page's console, read [`window.sqlite`](/api#window-sqlite) to inspect the same connection, even without the extension.

```js
const db = window.sqlite["local-demo"];
console.log(await db.devTool.getInfo());
console.table(
  await db.query("SELECT id, username, email FROM users ORDER BY id"),
);
```

On a fresh practice database, `getInfo()` reports `filename: "local-demo"` and `version: "0.0.0"`. The active file is `local-demo/versions/0.0.0.sqlite3`. To check persistence, reload the [practice page](/#practice), select the connection again and query the same row.

## Find the active file

Open **OPFS** for the selected database. In a new practice database, expand `versions/` to find `0.0.0.sqlite3` marked **Current**. After you create development version `0.0.1`, the marker moves to `0.0.1.dev.sqlite3`. The separate `metadata.sqlite3` file, marked **System**, stores version history.

Click a SQLite filename or choose **Preview data** in **Migrations** to open a **read-only copy**. Browse **Tables** or run a SELECT in the preview's **Query** tab. The preview's **Log** contains queries from that preview session only. Close and reopen the preview to see later changes. The explicit preview transfers a file in chunks. Files above 32 MiB use random reads from a local copy. Preview queries stop at 1,000 rows or 8 MiB.

To inspect a table definition, preview `metadata.sqlite3` and choose **Tables → release → DDL**. The preview and the live **DDL** view use the same SQLite syntax highlighting. **Copy DDL** in the live view copies the original SQL.

Choose the download that matches what you need.

- **Export** in the panel uses [`db.export()`](/api#db-export) to capture the active main database. The Playground's **Download database** button calls [`db.download()`](/api#db-download) directly. Both suggest `<name>-<version>.sqlite3`, for example `local-playback-1.0.0.sqlite3`.
- **Download** beside an OPFS file saves only that file, under its original name. Use it for metadata or a previous migration. Pause writes before copying raw files or exporting from older libraries without `db.export()`.

## Follow the connection lifecycle {#run-a-query}

1. In **Query**, enter `SELECT * FROM users` as a draft.
2. On the page, choose **Replay demo**. The app closes `local-demo` and opens `local-playback`. The old selection disappears and **Run SQL** becomes unavailable.
3. Choose **Try it live** again. Select the new `local-demo` entry and open **Query**. The panel keeps your draft while the same page and panel stay open. Review it before running it.

Each frame has its own connections. If two frames use the same name, select the entry for the frame you want. Closing DevTools leaves the application's connections open.

## Inspect an extension's offscreen document {#offscreen}

For an ordinary web page, use the standalone extension above. To inspect a Chrome extension that opens Web SQLite in its own offscreen document, include the [DevTools SDK](https://www.npmjs.com/package/web-sqlite-js-devtools) in that extension's development build. The host registers its own **SQLite** panel and connects to the existing database. Queries and writes affect the running extension.

### Use the template

The [Chrome extension template](https://github.com/wuchuheng/lazy-chrome-extension-template) includes the panel by default.

1. Install dependencies with `pnpm install --frozen-lockfile` and run `npm run build`. For hot updates, run `npm run dev` and keep Vite running.
2. Enable **Developer mode** at `chrome://extensions` and load `dist/` unpacked. Open the extension's details and inspect `src/offscreen/index.html`.
3. Choose **SQLite → db → logs**. The header shows the library version and the active migration separately. Reopen the inspector after reloading the extension.

Run `npm run build:release` for distribution. The template writes `dist-release/` and a ZIP in `release/` without the debugging SDK.

### Add the SDK to a Vite and CRXJS project

Install the SDK as a development dependency.

```sh
npm install -D web-sqlite-js-devtools
```

Place the plugin after CRXJS in `vite.config.ts`. Set `offscreen` to the emitted HTML path relative to the extension root.

```ts
import { crx } from "@crxjs/vite-plugin";
import { defineConfig } from "vite";
import { webSqliteDevTools } from "web-sqlite-js-devtools/vite";
import manifest from "./manifest.config";

export default defineConfig({
  plugins: [
    crx({ manifest }),
    webSqliteDevTools({ offscreen: "src/offscreen/index.html" }),
  ],
});
```

Run `npx vite build --mode development --outDir dist-debug`, load `dist-debug/` unpacked and inspect the offscreen document. The SDK runs only during a development build. The template adds its own hot reload support. Keep the debug output separate from your release.

## Why is the database missing?

- **The list is empty.** The extension shows connections open in the inspected tab. Check that you are on the page running SQLite and that `openDB` succeeded.
- **The document is unavailable.** Reloading the page replaces the previous connection. Select the new database in the sidebar. If the list stays empty, choose **Retry** when offered and check the extension's site access.
- **The rows keep changing.** Automatic playback uses `local-playback`. Choose **Try it live** on the page, then select the practice database in DevTools.
- **Quick Start printed a row, but the connection disappeared.** [Quick Start](/getting-started#usage) closes the connection in `finally`. In a local app, keep the connection open while inspecting it, then await [`db.close()`](/api#db-close). The file stays in [browser storage](/storage).
