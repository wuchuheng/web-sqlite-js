---
description: Inspect SQL on the live connection, preserve duplicate aliases and check for truncated output.
---

# db.devTool.execute

`execute(sql: string, params?: SQLParams, options?: InspectionOptions): Promise<InspectionResult>`

Run a script once on the application's connection. The first result set keeps column order and duplicate aliases. Even an empty result includes the column names.

**Writes affect the app.** Finish any open transaction first. If a later statement fails, earlier commits can persist. To make several statements succeed or fail together, include `BEGIN` and `COMMIT` in the same call. The worker rolls back an unfinished transaction and rejects the call.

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

Both columns are called `value`. Use the position to tell them apart. Here `result.rows[0][0]` is `7` and `result.rows[0][1]` is `null`.

## Check the result

- `truncated` is true if the result omitted rows to stay within 10,000 rows or 8 MiB of values. Narrow the query or read a large result in [snapshot batches](/api/open-cursor).
- `changes` counts changes during the script, including trigger writes. A rollback does not undo that counter.
- `lastInsertRowid` appears when the connection's last insert ID changes. `duration` measures execution time in milliseconds.

## Cancel a script

Pass `{ signal: controller.signal }` as the third argument and call `controller.abort()`. An `AbortError` confirms cancellation. **Check the affected rows before retrying** because the script may already have committed some changes.

Live inspection commands and individual cursor worker requests time out after 60 seconds. Ordinary app worker requests retain their [five-second deadline](/troubleshooting#worker-timeout).

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
