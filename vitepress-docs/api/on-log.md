---
description: Receive log entries from one Web SQLite connection and unsubscribe when finished.
---

# db.onLog

Register a listener for future log events on this connection.

`onLog(callback: (log: LogEntry) => void): () => void`

| Parameter  | Meaning                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------- |
| `callback` | Receives an entry with `level` (`"debug"`, `"info"` or `"error"`) and `data` of type `unknown`. |

**Returns** an unsubscribe function immediately. Save the function and call it when the listener is no longer needed. Use a different callback for each independent listener.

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

To check that the listener stops, [run two queries with `unsubscribe()` between them](/debugging#logging). Only the first query should reach your listener.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
