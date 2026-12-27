---
description: Inspect local SQLite tables, run SQL and follow changes in Chrome with the Web SQLite DevTools extension.
---

# Web SQLite DevTools

Use the Chrome extension to compare what your app shows with the rows stored in SQLite. This walkthrough uses the homepage **Playground** so you can inspect a real database without setting up a project.

The extension is optional. You can also inspect a connection in the page console or use [`db.devTool`](/api#db-devtool) to try schema changes.

## Try the 2.0 beta

The [unpacked extension](https://github.com/wuchuheng/web-sqlite-js-devtools#readme) works with the stable Playground. In **Query**, enter `SELECT 1 AS ok` and press **Ctrl+Enter** or **⌘+Enter**. The results grid should show one column named `ok` and one row. With text selected, the shortcut runs just that selection. Writes affect the same database as the app.

The [library beta](https://github.com/wuchuheng/web-sqlite-js/blob/main/specs/DEVTOOLS_BETA.md) adds automatic refresh after a write commits, column names for empty results, version history and isolated seed previews. Try it in a test app. On the stable Playground, refresh the table manually after an application write. The store build may have a different layout.

## Create, preview or roll back a change {#version-tools}

The unpacked 2.0 beta extension needs a page running **web-sqlite-js 2.4.0-beta.0 or later** for version history and seed previews. Select the intended database first. The controls operate on the same connection as the application.

| In the extension                        | What happens                                                                                                                                                          |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Migration → New development version** | Enter a higher version, migration SQL and optionally a seed. Review and confirm to switch the app to a persistent `dev` copy.                                         |
| **Seed → Preview seed**                 | Test only the supplied SQL on a temporary copy of the current version. Success or failure leaves the app and history unchanged.                                       |
| **Migration → Roll back**               | Available when the current version is `dev`. Select a target, review the versions to be removed and confirm. All newer development copies and their data are deleted. |

A `release` comes from the app's `openDB` configuration. Testing a `dev` copy does not publish it. See [how the two modes work](/releases#release-and-dev) and [how to ship a tested change](/releases#ship-a-migration).

## Inspect a table

1. Install **Web Sqlite DevTools** from the [Chrome Web Store](https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh).
2. Open the [Playground](/#playground) and choose **Try it live**. If you already see **Replay demo**, you are in practice mode. The database is `local-demo.sqlite3`.
3. In Chrome DevTools, choose **SQLite** and select `local-demo`. Older panels show `local-demo.sqlite3`. Keep the connection selected to follow its SQL log.
4. In the Playground, enter the statement below if needed. Choose **Run SQL** once. In the SQLite panel, choose **Tables → users** and compare the row for Sam with the Playground.

```sql
INSERT INTO users (username, email) VALUES ('Sam', 'sam@example.com');
```

![The Tables view with users selected on the left and the rows for foo, bar and baz in the grid on the right.](/web-sqlite-devtools.webp)

The left column lists tables. The example screenshot shows `baz`. In your database, look for `Sam` in the right grid. The ID and row count depend on your previous inserts.

## Inspect the live connection

The Playground uses Web SQLite 2.3.1. In the page console, read [`window.sqlite`](/api#window-sqlite) to inspect the same connection. This also works without the extension.

```js
const db = window.sqlite["local-demo"];
console.table(
  await db.query("SELECT id, username, email FROM users ORDER BY id"),
);
```

Open **Log** in the SQLite panel to see the statements for the selected connection. To check persistence, reload the practice page and select the connection again.

## Follow the connection lifecycle {#run-a-query}

Panels with live discovery show short names and distinguish frames. If your installed panel still shows filenames, use the page console for the lifecycle checks below.

1. In **Query**, enter `SELECT * FROM users` as a draft.
2. On the page, choose **Replay demo**. The app closes `local-demo` and opens `local-playback`. The old selection disappears and its **Execute** button becomes unavailable.
3. Choose **Try it live** again. Select the new `local-demo` entry before executing SQL. Your draft is preserved. Use **Tables → users** or the console example above to see the rows if the Query tab only shows a result placeholder.

Each frame has its own connections. If two frames use the same name, select the entry for the frame you want. Closing DevTools leaves the application's connections open.

## Why is the database missing?

- **The list is empty.** The extension shows connections open in the inspected tab. Check that you are on the page running SQLite and that `openDB` succeeded.
- **The rows keep changing.** Automatic playback uses `local-playback.sqlite3`. Choose **Try it live** on the page, then select the practice database in DevTools.
- **Quick Start printed a row, but the connection disappeared.** [Quick Start](/getting-started#usage) closes the connection in `finally`. In a local app, keep the connection open while inspecting it, then await [`db.close()`](/api#db-close). The file stays in [browser storage](/storage).
