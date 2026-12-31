---
description: Receive log entries from one Web SQLite connection and unsubscribe when finished.
---

# db.onLog

Register a listener for future log events on this connection.

`onLog(callback: (log: LogEntry) => void): () => void`

| Parameter  | Meaning                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------- |
| `callback` | Receives an entry with `level` (`"debug"`, `"info"` or `"error"`) and `data` of type `unknown`. |

**Returns** an unsubscribe function immediately. Save it and call it when you no longer need the listener.

Use a different callback for each independent listener. If you register the same callback twice on one connection, it runs once per entry. Either unsubscribe function removes it.

**Errors** thrown synchronously by a listener are logged to the console. They do not stop other listeners from receiving the event.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-example");
try {
  const unsubscribe = db.onLog((entry) => console.log(entry.level));
  try {
    await db.query("SELECT 1"); // Logs "debug"
  } finally {
    unsubscribe();
  }
} finally {
  await db.close();
}
```

To check that the listener stops, [run two queries with `unsubscribe()` between them](/logging#trace). Both queries run, but the listener receives a log entry only for the first.

## Label a call {#role}

SQL logs include `data.source` (`app`, `devtools` or `internal`). A caller can also set `role` to identify work it initiated. For example, the DevTools panel labels an automatic count with `devTool` and leaves a query you type unlabeled. Try these calls on an open connection with a log listener attached.

```js
const sql = "SELECT count(*) FROM main.sqlite_schema";
await db.devTool.execute(sql, undefined, { role: "devTool" });
await db.devTool.execute(sql);
```

Both calls produce a log with `source: "devtools"`. Only the first includes `data.role`. The optional `SqlLogOptions` object accepts `role?: string`. The library trims whitespace and omits the field for a missing or blank role. The label applies to success and error logs for that call only.

Pass the options as the third argument to `db.query`, `tx.query` or `db.devTool.execute`, or the first argument to `db.devTool.getInfo` or `db.devTool.getReleases`.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
