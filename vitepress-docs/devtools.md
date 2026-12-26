# Web SQLite DevTools

Use the Chrome extension to compare what your app shows with the rows stored in SQLite. This walkthrough uses the homepage **Playground** so you can inspect a real database without setting up a project.

The extension is optional. The library's [`db.devTool`](/api#db-devtool) methods serve a different purpose. They let you try schema changes in development.

## Inspect a table

1. Install **Web Sqlite DevTools** from the [Chrome Web Store](https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh).
2. Open the [homepage](/) and choose **Try it live**. Wait for **Practice database ready**. This opens `local-demo.sqlite3`.
3. In the Playground, choose **Insert** and **Run SQL**. Look for the new `baz` row in **Live Data View**.
4. Open Chrome DevTools in the same tab and choose **Sqlite**. Select `local-demo.sqlite3`, then choose **Tables → users**.

![The Tables view with users selected on the left and the rows for foo, bar and baz in the grid on the right.](/web-sqlite-devtools.webp)

The left column lists tables. The right grid shows the selected table's columns and rows. On a fresh example, `baz` appears at ID `3`. If you have used this database before, the ID and row count may differ.

## Run a query

In the extension's top bar, switch from **Tables** to **Query**. Keep the practice database selected and run this read-only statement.

```sql
SELECT id, username, email FROM users ORDER BY id;
```

Compare the ID and email of the new row with the Playground. Reload the page and wait for the practice database to reopen. Select it again and rerun the query. The same row should still be there.

## Why is the database missing?

- **The list is empty.** The extension shows connections open in the inspected tab. Check that you are on the page running SQLite and that `openDB` succeeded.
- **The rows keep changing.** Auto Demo uses `local-playback.sqlite3`. Switch to **Playground** and choose `local-demo.sqlite3` again.
- **Quick Start printed a row, but the connection disappeared.** [Quick Start](/getting-started#usage) closes the connection in `finally`. In a local app, keep the connection open while inspecting it, then await [`db.close()`](/api#db-close). The file stays in [browser storage](/storage).
