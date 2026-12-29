---
description: Install Web SQLite DevTools from the Chrome Web Store, inspect your first table and run SQL against the database your app has open.
next: false
---

<script setup>
import { chromeStore } from "./.vitepress/navigation";
</script>

# Web SQLite DevTools

See what your app actually saved. Install the extension, open the Playground and follow a new row into the **SQLite** panel in Chrome DevTools.

<div class="devtools-actions">
  <a :href="chromeStore" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-chrome" aria-hidden="true"></i> Install from Chrome Web Store <span aria-hidden="true">↗</span></a>
  <a href="/#practice">Open Playground</a>
</div>

## Inspect your first table {#load-the-chrome-extension}

1. In the Chrome Web Store, select **Add to Chrome** and confirm installation.
2. Open the [Playground in practice mode](/#practice). If it was already open, reload the tab. Leave the page open.
3. Open Chrome DevTools, choose **SQLite**, then select **local-demo → Tables → users**. On a fresh visit, look for `foo` and `bar` in both the Playground and the panel. If you’ve been here before, you may see your earlier rows too.

[No database listed?](#why-is-the-database-missing) The extension shows open connections in the inspected tab. You can also [inspect the connection in the console](#inspect-the-live-connection) without installing the extension.

## Check a saved row {#inspect-a-table}

In the **Playground** SQL editor, paste the following insert and choose **Run SQL** once. If Sam is already there, use a fresh name in both statements on this page.

```sql
INSERT INTO users (username, email) VALUES ('Sam', 'sam@example.com');
```

Find the new name in **Tables → users**. Here Sam appears under the two original rows. Your ID and row count may differ.

![The SQLite panel shows foo, bar and the newly inserted Sam in the users table of local-demo.](/web-sqlite-devtools.png)

**Reload the Playground.** Select `local-demo` again. Can the panel still find your row?

Open **Query** in the SQLite panel. It uses the app’s live connection, so writes here change the app’s data. Run this read with **Ctrl+Enter** or **⌘+Enter**. If you select part of the text, only the selection runs.

```sql
SELECT id, username, email FROM users WHERE username = 'Sam';
```

Check that the returned name and email match the row you just added. To follow the same experiment in an embedded tutorial, [find the example’s frame](#examples).

::: details Keep a row in view while the app writes

If you see **Auto refresh** beside **Refresh rows** at the bottom of the grid, turn it off to keep your place while the app writes. When **Data changed** appears, click **Refresh rows** once or switch **Auto refresh** back on. The panel remembers your choice.

Editing a row pauses updates. If the table changes while you type, the panel keeps your draft visible and blocks saving it over newer data. Copy any values you want to keep, then cancel and review the latest row. The panel uses [commit notifications](/api/on-change) to skip writes to unrelated tables when the connection supplies table names.

:::

## Inspect a running example {#examples}

Open a tutorial and leave its example on screen. Choose **SQLite** in Chrome DevTools for that tab. Each embedded app runs in its own frame. When several examples are open, the panel can show several connections. If two names match, use the **Frame** number to pick the one you want.

| Example                                                                                      | Database                                         | Table                |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------ | -------------------- |
| [React](/frameworks/react) or [Next.js](/frameworks/next)                                    | `todos-react`                                    | `todos`              |
| [Vue](/frameworks/vue) or [Nuxt](/frameworks/nuxt)                                           | `todos-vue`                                      | `todos`              |
| [Angular](/frameworks/angular), [Svelte](/frameworks/svelte) or [SolidJS](/frameworks/solid) | `todos-angular`, `todos-svelte` or `todos-solid` | `todos`              |
| [First note](/blog/react-sqlite) in any framework                                            | `article-notes`                                  | `notes`              |
| [Related notes](/blog/react-relational) in any framework                                     | `article-books`                                  | `notebooks`, `notes` |
| [Field notes in three steps](/tutorials/steps)                                               | `lesson-field-notes`                             | `notes`              |
| [Finished notebook](/tutorials/notes)                                                        | `tutorial-notes`                                 | `notes`              |
| [Snapshot lab](/tutorials/backup)                                                            | `tutorial-backup`                                | `revisions`          |
| [Task tutorial](/tutorials/todos)                                                            | `tutorial-tasks`                                 | `tasks`              |

Add `Pack water` in the [React example](/frameworks/react#todos). Open **todos-react → Tables → todos** and find the title you entered.

![The SQLite panel shows Pack water in the todos table of the embedded todos-react database.](/articles/devtools-todos.png)

If you use the Console, select the demo frame from Chrome’s execution context menu before checking `window.sqlite`. Reloading the example creates a new connection, so select it again if necessary.

## Follow the connection lifecycle {#run-a-query}

On the [practice page](/#practice), watch what happens to the panel when you switch databases.

1. Choose **local-demo → Query** and enter `SELECT * FROM users` as a draft.
2. On the page, choose **Replay demo**. The app closes `local-demo` and opens `local-playback`. The old selection disappears and **Run SQL** becomes unavailable.
3. Choose **Try it live** again. Select the new `local-demo` entry and open **Query**. The panel keeps your draft while the page and panel stay open. Review it before running it.

Closing DevTools leaves the application’s connections open.

## Inspect the query and its log

Choose **Format** to indent the selected SQL or the whole script when nothing is selected. Formatting leaves the database untouched. Press **Ctrl+Z** or **⌘+Z** to undo the edit.

Open **Log** to see highlighted SQL. Expand an entry to inspect the full statement and any bound values. Use **All versions** to filter by migration version. **Open in editor** loads the selected statement for review without running it.

The header shows **Current migration**, the **web-sqlite-js** library version and the **SQLite** engine version. In a narrow panel, use the database and object pickers at the top.

### Panel settings

Open **Settings** with **Ctrl+/** or **⌘+/**. **About** shows the extension version. Use the sun or moon button to switch themes. The panel remembers your choice.

**Open databases** shows each connection's current version and the size of its active SQLite file. The creation time comes from the initial version in the local release history. Historical copies and metadata are excluded from the size.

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

Use the **Development tools** wrench in **Migrations** to work with the active database. Save any data you need before rolling back. Rollback deletes the newer development copies and their rows.

| Action           | What happens                                                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **New version**  | Enter a higher version, migration SQL and optionally a seed. Choose **Review changes**, then **Create and switch** to move the app to a persistent `dev` copy.                      |
| **Seed preview** | Choose **Preview seed** to run only the supplied SQL on an in-memory copy of the current database. The preview skips your migration draft and leaves the app and history unchanged. |
| **Roll back**    | When the current version is `dev`, choose a target, select **Review rollback** and then **Confirm rollback**. This deletes every newer development copy and its data.               |

For example, in **Seed preview**, try `UPDATE users SET username = 'Test' WHERE username = 'Sam'`. After the preview, [look up Sam again](#inspect-a-table) on the live connection. The name should still be Sam.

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

- **Export** in the panel uses [`db.export()`](/api/export) to capture the active main database. The Playground's **Download database** button calls [`db.download()`](/api/download) directly. Both suggest `<name>-<version>.sqlite3`, for example `local-playback-1.0.0.sqlite3`.
- **Download** beside an OPFS file saves only that file, under its original name. Use it for metadata or a previous migration. Pause writes before copying raw files or exporting from older libraries without `db.export()`.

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
- **Quick Start printed a row, but the connection disappeared.** The [plain JavaScript example](/getting-started?setup=vanilla#usage) closes its connection in `finally`. The [framework examples](#examples) keep theirs open while mounted. In a local app, keep the connection open while inspecting it, then await [`db.close()`](/api/close). The file stays in [browser storage](/storage).

## For extension contributors

<details>
<summary>Load an unpacked build from source</summary>

Follow the [extension repository instructions](https://github.com/wuchuheng/web-sqlite-js-devtools#readme). Enable one copy of the extension at a time. The launcher uses `build/` and the Vite development server writes to `build-dev/`.

If you run `./start-chromuim.sh` from the extension checkout, Chromium opens the practice page directly. If it reuses an existing process for that profile, reload the extension in `chrome://extensions`, then close and reopen DevTools. Opening **SQLite** tries to restore a missing page connection once. If the connection is still missing, check site access and reload the inspected page.

</details>
