---
description: Use db.onChange to spot when a cached SQLite result needs a refresh and stop listening when the screen closes.
---

# Change notifications

A task list shows a count at the top of the screen. The form can add a task, and an import can add dozens. How does the count know when to update?

If the form is the only writer, refresh the count after saving. When several parts of your app write through one connection, [`db.onChange`](/api/on-change) gives them a common signal.

## Watch one batch {#watch}

Run this example in a browser app [set up for Web SQLite](/getting-started#quick-start). It starts listening after creating the table, then saves two tasks in one [transaction](/transactions).

```js
import openDB from "web-sqlite-js";

const db = await openDB("task-count");
try {
  await db.exec("CREATE TABLE IF NOT EXISTS tasks (title TEXT PRIMARY KEY)");

  let notifications = 0;
  const stop = db.onChange(() => {
    notifications++;
  });
  try {
    await db.transaction(async (tx) => {
      await tx.exec("INSERT OR REPLACE INTO tasks VALUES (?)", ["Pack"]);
      await tx.exec("INSERT OR REPLACE INTO tasks VALUES (?)", ["Book train"]);
    });
    const rows = await db.query("SELECT count(*) AS total FROM tasks");
    console.log(notifications, rows[0].total);
  } finally {
    stop();
  }
} finally {
  await db.close();
}
```

With an empty table, the console shows `1 2`. The listener received one notification when the transaction committed, and the query counted two tasks. If the second insert fails and the transaction rolls back, the listener gets no notification for that batch.

## Decide what to refresh

To decide whether to refresh the task count, accept the `change` argument in the `db.onChange` callback. When `change.tables` is a list, it names the tables in the main database that may have changed.

- If the list includes `tasks`, mark the count as stale.
- If the list names only other tables, the count can stay as it is.
- If `change.tables` is `null`, treat all cached results for this connection as stale.

The callback receives no rows. Run the count query again when you need the new total. Counting notifications won’t tell you how many rows changed.

Keep writes out of the listener. A write can trigger it again.

When the screen closes, call the unsubscribe function returned by `db.onChange` (`stop()` in the example). If you [open a new connection](/opening), subscribe again on that connection.
