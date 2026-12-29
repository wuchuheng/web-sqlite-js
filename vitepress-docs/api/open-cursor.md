---
description: Read snapshot rows in bounded batches using a cursor and close it early or cancel the operation.
---

# db.devTool.openCursor

`openCursor(sql: string, params?: SQLParams, options?: InspectionOptions): Promise<InspectionCursor>`

Read one query in batches from a snapshot of the main database. Later writes stay out of this snapshot. Column names and positional rows preserve duplicate aliases.

**Memory** — The worker needs space for the full database image and SQLite’s working data. Fetching a smaller batch limits the data transferred per request. Only one cursor can be open per connection.

Writes, multiple statements and statements without result columns are rejected. Pass `{ signal: controller.signal }` as the third argument to cancel the cursor with `controller.abort()`.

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
      if (done) break; // A short batch can still have more rows.
    }
  } finally {
    await cursor.close();
  }
} finally {
  await db.close();
}
```

## Fetch and close

`cursor.fetch(limit?: number): Promise<InspectionBatch>` defaults to 500 rows. Choose an integer from 1 to 1,000 and await each fetch before starting the next. Each batch includes `rows`, `done` and `duration` in milliseconds.

A batch can reach 2 MiB of values before it reaches the requested row count. Continue until `done` is true. If a single row exceeds 2 MiB, the fetch rejects. Select smaller fields or try `length(blob_column)`.

`cursor.close(): Promise<void>` releases the snapshot. Keep it in `finally` so breaking out of the loop early frees the worker. It is safe to call again. The cursor closes automatically after the last batch, five idle minutes, a connection close or a version switch, including a development rollback.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
