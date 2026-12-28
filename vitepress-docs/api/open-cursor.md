---
description: Read snapshot rows in bounded batches using a cursor and close it early or cancel the operation.
---

# db.devTool.openCursor

`openCursor(sql: string, params?: SQLParams, options?: InspectionOptions): Promise<InspectionCursor>`

Prepare one read-only statement on an independent snapshot of main. Keep duplicate aliases with column names and positional rows. Writes, multiple statements and statements without result columns are rejected. Pass an `AbortSignal` to cancel the cursor.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-cursor");
try {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT)",
  );
  await db.exec("INSERT OR IGNORE INTO users VALUES (?, ?)", [1, "Alice"]);
  const controller = new AbortController();
  const cursor = await db.devTool.openCursor(
    "SELECT id, username FROM users WHERE id >= ? ORDER BY id",
    [1],
    { signal: controller.signal },
  );
  try {
    console.log(cursor.columns);
    for (;;) {
      const { rows, done } = await cursor.fetch(500);
      console.log(rows); // [[1, "Alice"]]
      if (done) break;
    }
  } finally {
    await cursor.close();
  }
} finally {
  await db.close();
}
```

## Fetch and close

`cursor.fetch(limit?: number): Promise<InspectionBatch>` defaults to 500 rows. Each batch includes `rows`, `done` and `duration` in milliseconds. `cursor.close(): Promise<void>` releases the snapshot and is safe to call again.

A fetch returns up to 1,000 rows and 2 MiB of values. Check `done` even for a short batch. A larger single row rejects the read. Select smaller fields or use `length(blob_column)`. One cursor can be open per connection. It expires after five idle minutes. Close, rollback or a version switch ends inspection. The worker needs memory for the database image and any SQLite working data. This bounds result transfer and leaves later app writes out of the snapshot.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
