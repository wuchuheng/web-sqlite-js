---
description: Inspect SQL on the live connection, preserve duplicate aliases and check for truncated output.
---

# db.devTool.execute

`execute(sql: string, params?: SQLParams, options?: InspectionOptions): Promise<InspectionResult>`

Run a script once on the application's connection. The first result set keeps column order and duplicate aliases. Even an empty result includes the column names.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-example");
try {
  const result = await db.devTool.execute("SELECT ? AS value, NULL AS value", [
    7,
  ]);
  console.log(result.columns); // ["value", "value"]
  console.log(result.rows); // [[7, null]]
} finally {
  await db.close();
}
```

- `rows` contains up to 10,000 rows. If `truncated` is true, narrow the query before exporting.
- `duration` is in milliseconds. `changes` counts changes during the script, including trigger writes. A rollback does not undo that counter. `lastInsertRowid` appears when the connection's last insert ID changes.
- **Writes affect the app.** Finish any open transaction first. Include `BEGIN` and `COMMIT` in the same call for atomic changes. The worker rolls back an unfinished transaction and rejects the call.

To stop a live script use `db.devTool.execute(sql, params, { signal: controller.signal })` and call `controller.abort()`. An `AbortError` confirms cancellation. Previously committed statements can persist. Check the database before deciding whether to run a failed write again. Live inspection stops returning rows at 10,000 rows or 8 MiB of values. Live commands and individual snapshot requests time out after 60 seconds. Ordinary app worker requests retain their five-second deadline. Use transactions for bulk writes.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
