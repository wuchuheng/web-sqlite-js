---
description: Listen for local commits and version switches and decide when to run another query.
---

# db.onChange

`onChange(callback: () => void): () => void`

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

`Changed` tells you a commit occurred. To show the saved message, your app would run a query such as `SELECT message FROM events`.

If you close and reopen the database, subscribe to the new connection. To follow opens and closes in the current window, use the [lifecycle events](/api#window-sqlite).

## Which tables changed?

The npm package calls the listener without an argument. Refresh any reads that might depend on the change.

::: details Using a build that supplies table names?

If your callback receives a `DatabaseChange` object, use `change.tables` to skip unrelated writes.

- `change.tables` lists distinct table names in `main` that the statements may have written, including trigger targets. Names use the spelling from the schema. A conditional trigger can appear even if it changed no rows.
- `change.tables === null` means the scope is unknown. Refresh any dependent reads. This includes schema changes and version switches.

For a join, check all of its source tables. For views, virtual tables and their shadow tables, refresh on every notification unless you know all the dependencies. The event carries no row values.

:::

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
