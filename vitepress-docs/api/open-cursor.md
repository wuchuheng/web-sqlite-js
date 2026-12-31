---
description: Read snapshot rows in bounded batches using a cursor and close it early or cancel the operation.
---

# db.devTool.openCursor

`openCursor(sql: string, params?: SQLParams, options?: InspectionOptions): Promise<InspectionCursor>`

Read one query in batches from a snapshot of the main database. Later writes stay out of this snapshot. `openCursor` rejects writes, multiple statements and statements without result columns. Only one cursor can be open per connection.

**Memory** — Fetching a smaller batch limits the data transferred per request. The cursor worker still needs space for the full database image and SQLite’s working data.

## Example

Each row is an array whose values match `cursor.columns` by position, so duplicate aliases are preserved. The output shown assumes an initially empty `users` table.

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

`cursor.fetch(limit?: number): Promise<InspectionBatch>` defaults to 500 rows. Choose an integer from 1 to 1,000 and await each fetch before starting the next. Each batch includes `rows`, `done` and `duration` (worker fetch time in milliseconds).

Each batch holds up to 2 MiB of values, so it can contain fewer rows than requested. Process every batch, including the one where `done` is true. If `done` is false, fetch again even if the batch is short.

If a single row exceeds 2 MiB, the fetch rejects and the cursor closes. Open a new cursor with a query that selects smaller fields or uses `length(blob_column)`.

`cursor.close(): Promise<void>` releases the snapshot. Keep it in `finally` so breaking out of the loop early frees the cursor worker. It is safe to call again. The cursor closes automatically after the last batch, five idle minutes, a connection close or a version switch, including a development rollback.

To cancel while opening the cursor or reading batches, pass `{ signal: controller.signal }` as the third argument to `openCursor`, as in the example. Calling `controller.abort()` closes the cursor and rejects any pending `openCursor()` or `fetch()` call with an `AbortError`. Calling `cursor.close()` during a fetch also cancels that fetch.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
