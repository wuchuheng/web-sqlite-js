---
description: Trace SQL queries, inspect bound parameters and subscribe to database logs with web-sqlite-js debug mode and db.onLog.
---

# Debugging and logging

You saved “Buy milk”. Now the app shows an empty list. Is the row missing, or did the app ask for the wrong note?

If you just want to see which rows exist, open [Web SQLite DevTools](/devtools). To see which question the app actually asked, follow the query below.

::: warning Protect private data
SQL and bound values can contain personal information. Use test data for debugging and review what you send to a logging service.
:::

## Debug mode

Open the Console in your [configured app](/getting-started#setup-http-headers). Include **Info** and **Verbose** messages. Run this module with its temporary table so each attempt starts with exactly one note.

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

The query returns `[{ body: "Buy milk" }]`. Find the **Debug:sql** line containing `WHERE id = ?`. Look just to the right of the SQL. The value in brackets tells you which ID the app sent.

![Debug console showing the insert of Buy milk at ID 1 and the SELECT with a bound value of 1](./assets/debug.png)

Now change **only the last** `[1]` to `[2]` in the query. Run the module again. The result is `[]`. Compare the two log entries. The insert still uses ID 1, but the lookup asks for ID 2. Changing the lookup back to `[1]` finds the note again.

The duration beside each statement measures work in the SQLite worker. Your page also waits for queued work and the reply. If the result appears without SQL, check the `debug: true` option and clear the console filters.

## Logging

What if you want to trace just one query? [`db.onLog`](/api/on-log) lets you listen on an open connection even with `debug` turned off. To refresh a view after a commit, use [`db.onChange`](/api/on-change).

### Subscribe to log events

Insert the snippet at the end of the module's `try` block, before the `finally` that closes the database. To isolate the listener output, set `debug: false` in the module.

```js
const unsubscribe = db.onLog(({ level, data }) => {
  console.log(level, data);
});
try {
  await db.query("SELECT 1");
} finally {
  unsubscribe();
}
await db.query("SELECT 2");
```

You should see a `debug` entry for `SELECT 1`. Calling `unsubscribe()` removes this listener immediately, so `SELECT 2` no longer reaches it. With `debug: true`, the worker can still print both statements.

### Trace a statement

SQL log entries include `sql`, `duration` in milliseconds and a `source`. The worker labels application statements `app`, console executions and seed previews `devtools`, and metadata operations `internal`. Look for `bind` when the statement uses parameters and `error` when execution fails.

Statements in the same [`db.transaction`](/api/transaction) share a numeric `transactionId` on that connection. In [DevTools](/devtools), use the **Log** filters to follow a transaction or find slow statements.

### Filter by log level

| Level   | Typical event                                      |
| ------- | -------------------------------------------------- |
| `debug` | A statement finishes, including its execution time |
| `info`  | A transaction commits or rolls back                |
| `error` | A write fails or a worker request times out        |

To focus on failures, replace only the listener registration in the previous snippet. Keep the calls to `unsubscribe()` and `db.close()` in their respective `finally` blocks.

```js
const unsubscribe = db.onLog(({ level, data }) => {
  if (level === "error") console.error(data);
});
```

The successful queries produce no output from this listener. Always handle rejected promises in your application. For example, an empty query fails validation before the worker can log it. If the worker [times out](/troubleshooting#worker-timeout), check whether the write completed before retrying.
