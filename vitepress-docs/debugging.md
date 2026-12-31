---
description: Find a missing row by inspecting the SQLite table, reading the SQL and checking the values the app bound to the query.
---

# Debugging SQL {#debugging-and-logging}

You saved “Buy milk”. The list is empty. Did the write fail, or did the app look up the wrong note?

Start in [Web SQLite DevTools](/devtools). Select the open database and inspect the table. If the note is missing there too, [check which file the app opened](/troubleshooting#missing-data). If you can see the row, trace the query.

## Debug mode

::: warning Use test data
SQL and bound values can contain personal information. Review the output before sharing logs.
:::

Set `debug: true` in the app’s `openDB` call. In the browser console, include **Info** and **Verbose** messages. Reproduce the empty list and find the **Debug:sql** line for the list’s `SELECT`. Compare the values after the SQL with the row you saw in DevTools.

To try the “Buy milk” example, use this module in `src/main.js` in your [Quick Start project](/getting-started#usage). Each run creates a temporary table that disappears when the connection closes.

```js
import openDB from "web-sqlite-js";

const db = await openDB("debug-example", { debug: true });
try {
  await db.exec("CREATE TEMP TABLE notes (id INTEGER PRIMARY KEY, body TEXT)");
  await db.exec("INSERT INTO notes VALUES (?, ?)", [1, "Buy milk"]);
  console.log(await db.query("SELECT body FROM notes WHERE id = ?", [1]));
} finally {
  await db.close();
}
```

The result should be `[{ body: "Buy milk" }]`. Find the **Debug:sql** line containing `WHERE id = ?`. The `[1]` after the SQL shows that the query used the same ID as the insert.

## Reproduce the empty list

Change only the query’s `[1]` to `[2]` and run the module again. The insert still saves ID 1. This time the query asks for ID 2 and returns `[]`. Restoring `[1]` brings the note back.

Back in your app, if the ID is correct and a manual query returns the row, check when the UI last read the table. If you use a [framework query](/frameworks/#signatures) named `list`, call `await list.refresh()` after a successful save. Retry just the read to avoid submitting the form twice.

<span id="subscribe-to-log-events"></span><span id="trace-a-statement"></span><span id="filter-by-log-level"></span>

## Trace one operation {#logging}

In a busy app, [subscribe with `db.onLog` and unsubscribe](/logging#trace) around the operation you want to trace. Other statements on the same connection can appear during that interval.

In the debug console below, the `INSERT` took 19.57 ms and the `SELECT` took 2.22 ms. The duration in a SQL log measures work in the SQLite worker. Your page also waits for queued work and the reply.

![Debug:sql shows the time in parentheses after the bound value on the INSERT line and directly after the SQL on the SELECT line.](./assets/debug.png)

If a write [times out](/troubleshooting#worker-timeout), check whether it completed before you retry.
