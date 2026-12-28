---
description: Listen for local commits and version switches and decide when to run another query.
---

# db.onChange

`onChange(callback: () => void): () => void`

Subscribe to commits and version switches on this connection. Use a notification to read fresh data. Several commits in a single SQL call can produce one notification. A read, a rolled-back transaction or a seed preview leaves the view unchanged.

The method returns an unsubscribe function immediately. The library reports synchronous listener errors in the console. Handle errors from any asynchronous work inside the listener.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-events");
try {
  await db.exec("CREATE TABLE IF NOT EXISTS events (message TEXT)");
  const stop = db.onChange(() => console.log("Changed"));
  try {
    await db.exec("INSERT INTO events VALUES (?)", ["Saved"]);
  } finally {
    stop();
  }
} finally {
  await db.close();
}
```

The callback receives no row details. Avoid writes inside it because another commit can trigger it again. If you close and reopen the database, subscribe to the new connection. To follow opens and closes in the current window, use the [lifecycle events](/api#window-sqlite).

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
