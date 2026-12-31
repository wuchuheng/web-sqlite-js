---
description: Inspect SQL on the live connection, preserve duplicate aliases and check for truncated output.
---

# db.devTool.execute

`execute(sql: string, params?: SQLParams, options?: InspectionOptions & SqlLogOptions): Promise<InspectionResult>`

The third argument accepts a cancellation `signal` and an optional [log role](/api/on-log#role). Both apply only to this call.

Run a script once on the application's connection. Only the first result set supplies `columns` and `rows`. Column names stay in order, including duplicate aliases, even when there are no rows.

**Writes affect the app.** Finish any open app transaction before calling `execute`. If the transaction is still open, the worker rejects the call before running the script.

If a later statement fails, earlier commits can persist. To make several statements succeed or fail together, put them between `BEGIN` and `COMMIT` in the same call. If the script leaves a transaction open, the worker rolls it back and rejects the call.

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

`truncated` is true if returning the next row would exceed 10,000 rows or 8 MiB of values in total. Check it even when `rows` is empty. The first row alone may exceed 8 MiB.

Truncation limits the output. Later statements still run, so rerunning the script can repeat writes.

For a large read-only query, narrow the query or run it separately in [snapshot batches](/api/open-cursor). Each row must fit within 2 MiB for a snapshot fetch to succeed. If a row exceeds that limit, select smaller fields.

- `changes` counts changes during the script, including trigger writes. A rollback does not undo that counter.
- `lastInsertRowid` appears only if the connection's last insert ID differs at the end of the script from its value at the start.
- `duration` measures execution time in milliseconds.

## Cancel a script

Create a controller with `const controller = new AbortController()` and pass `{ signal: controller.signal }` as the third argument to `execute`. If the script has no parameters, pass `undefined` as the second argument.

To request cancellation while the script is running, call `controller.abort()`. An `AbortError` confirms cancellation. **Check the affected rows before retrying** because the script may already have committed some changes.

Live inspection commands and individual cursor worker requests time out after 60 seconds. Ordinary app worker requests retain their [five-second deadline](/troubleshooting#worker-timeout).

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
