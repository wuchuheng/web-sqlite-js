---
description: Run SQL on an open browser database, trace a statement in Log and narrow a query when the result is truncated.
---

# Query and logs

You’ve found a [saved row](/devtools#inspect-a-table) in **Tables**. Can you retrieve the same row with SQL?

## Run a query {#run-a-query}

In the <a href="/#practice" target="_blank" rel="noopener noreferrer">Playground ↗</a> tab, choose **Try it live** if the demo is playing. In Chrome DevTools, open **SQLite → local-demo → Query**.

**Writes change the app’s data.** The editor runs SQL on the app’s open connection. Check the selected database and statement before running a script.

Paste this query into **Query**. Replace `Sam` with the name you saved, or try `foo` on a fresh database.

```sql
SELECT id, username, email
FROM users
WHERE username = 'Sam';
```

If you’ve selected text, only the selection runs. To run the whole script, clear the selection. Choose **Run SQL** or press **Ctrl+Enter** or **⌘+Enter**.

Compare the ID and email with **Tables → users**. If several rows have the same name, use the ID to identify the row you saved.

## Follow a statement into Log {#inspect-the-query-and-its-log}

In the Playground page’s own SQL editor, save any SQL you want to keep. Replace the editor contents with the `SELECT` you ran in **Query** and choose **Run SQL** on the page.

In the **SQLite** panel, open **Log** and expand the matching entry to see the SQL and any bound values. Use **All versions** to filter by migration version.

**Open in editor** loads the statement for review. Check any parameters before running it. **Format** indents the selection or the whole script without executing SQL. Undo the edit with **Ctrl+Z** or **⌘+Z**.

Choose **Pause** to read a busy log and **Resume** to see new activity. **Clear** removes the log entries but leaves the query history intact.

The editor keeps up to 50 successful queries per database filename. Sites using the same filename can share this history. Use **Clear history** before sharing a profile and treat SQL, bound values and downloads as sensitive.

To capture statements in your own app, see [logging with `db.onLog`](/logging).

## What if the result is truncated? {#work-with-large-results}

**Run SQL** executes the statement once. You can page through the result 100 rows at a time without running it again. The panel stops collecting rows when it reaches either 10,000 rows or 8 MiB of values.

If you see **Truncated**, copying or downloading includes only the partial result. Avoid repeating a write to recover missing output.

For a large read, select only the columns you need and request rows in batches. For example, if the last ID you read was `3`, this query returns up to 100 users after that ID.

```sql
SELECT id, username
FROM users
WHERE id > 3
ORDER BY id
LIMIT 100;
```

For each new batch, change the number in `WHERE id > 3` to the last ID returned and run the query again.

Separate queries can reflect changes made between batches. If you need all batches to reflect a single point in time, use [`db.devTool.openCursor()`](/api/open-cursor) in your app.

## What happens to a draft when the connection closes?

In **local-demo → Query**, type `SELECT * FROM users` and leave it unexecuted. On the page, choose **Replay demo**. The app closes `local-demo` and opens `local-playback`. The old selection disappears and **Run SQL** becomes unavailable.

Choose **Try it live** again. Select the new `local-demo` entry and reopen **Query**. Your draft stays available while the page and panel stay open. Closing DevTools leaves the app’s connections open.
