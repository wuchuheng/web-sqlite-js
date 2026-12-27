---
description: Trace SQL queries, inspect bound parameters and subscribe to database logs with web-sqlite-js debug mode and db.onLog.
---

# Debugging and logging

If a query returns unexpected rows, start with [debug mode](#debug-mode) to inspect the SQL and its parameters. To trace statements, [subscribe to logs](#logging). To refresh a view after a commit, use [`db.onChange`](/api#db-onchange-callback). To browse the table itself, open [Web SQLite DevTools](/devtools).

::: warning Protect private data
SQL and bound values can contain personal information. Use test data for debugging and review what you send to a logging service.
:::

## Debug mode

This example looks up a note by its ID. Open the Console in your [configured app](/getting-started#setup-http-headers), include **Info** and **Verbose** messages and run the following module.

```js
import openDB from "web-sqlite-js";

const db = await openDB("debug-example", { debug: true });
try {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, body TEXT)",
  );
  await db.exec("INSERT OR IGNORE INTO notes VALUES (?, ?)", [1, "Buy milk"]);
  console.log(await db.query("SELECT body FROM notes WHERE id = ?", [1]));
} finally {
  await db.close();
}
```

The query prints `[{ body: "Buy milk" }]`. Find the corresponding `Debug:sql` line. Read it from left to right.

1. **SQL** — `WHERE id = ?` means SQLite filters by ID.
2. **Bound values** — `[1]` supplies the value for the placeholder. A different ID can explain an empty result.
3. **Duration** — The time in milliseconds covers the operation in the worker. The page also waits for queued work and the response.

![SQL statements and execution times in the browser console](./assets/debug.png)

The screenshot shows another run using the named parameter `$body`. Values and timings vary. If you see the result but no SQL, confirm you passed `{ debug: true }` when opening the connection and removed any console filters.

## Logging

[`db.onLog`](/api#db-onlog-callback) works even when `debug` is off. The listener only receives events emitted while it is subscribed.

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

In `web-sqlite-js@2.4.0-beta.1`, SQL log entries include `sql`, `duration` in milliseconds and a `source`. The worker labels application statements `app`, console executions and seed previews `devtools`, and metadata operations `internal`. Look for `bind` when the statement uses parameters and `error` when execution fails.

Statements in the same [`db.transaction`](/api#db-transaction-fn) share a numeric `transactionId` on that connection. In [DevTools](/devtools), use the **Log** filters to follow a transaction or find slow statements.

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
