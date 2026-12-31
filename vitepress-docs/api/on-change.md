---
description: Listen for local commits and version switches and decide when to run another query.
---

# db.onChange

`onChange(callback: (change: DatabaseChange) => void): () => void`

Subscribe to commits and version switches on this connection. Use the notification to decide which queries to run again. A write inside the callback can trigger another notification and start a loop.

Several commits in a single SQL call can produce one notification. A read, a rolled-back transaction or a seed preview sends none.

The method returns an unsubscribe function immediately. The library reports synchronous listener errors in the console. Handle errors from any asynchronous work inside the listener.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-events");
try {
  await db.exec("CREATE TABLE IF NOT EXISTS events (message TEXT)");
  const stop = db.onChange(() => {
    console.log("Changed");
  });
  try {
    await db.exec("INSERT INTO events VALUES (?)", ["Saved"]);
  } finally {
    stop();
  }
} finally {
  await db.close();
}
```

In this example, the listener logs `Changed` when the insert commits. The notification carries no rows. To show the saved message, your app would run a query such as `SELECT message FROM events`.

If you close and reopen the database, subscribe to the new connection. To follow opens and closes in the current window, use the [lifecycle events](/api#window-sqlite).

## Which tables changed?

Accept the `change` argument in the callback and inspect `change.tables`. Its value is either a list of tables in the main database that may have changed or `null`.

For a query that reads only `events`, use the notification to [decide what to refresh](/changes#decide-what-to-refresh).

- If the list includes `events`, treat the query result as stale.
- If the list names only other tables, you can keep the current result.
- If `change.tables` is `null`, any table could be affected. Treat all cached results for this connection as stale.

If a result is stale, rerun the query when you need up-to-date data.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
