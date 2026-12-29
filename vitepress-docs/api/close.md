---
description: Close the SQLite Worker, release a database name and keep the file for the next session.
---

# db.close

Close the connection and release its name for [reopening](/api/open-db).

`close(): Promise<void>`

**Returns** a promise that resolves with no value when the worker has closed the database. Files remain in storage.

**Errors** during worker communication can reject the promise. Await the close before reopening.

## Example

This module owns the connection, so it can close it in `finally`. If several components share a connection, let its owner close it after the last component finishes.

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-close");
try {
  console.log(await db.query("SELECT 1 AS ready"));
} finally {
  await db.close();
}
console.log(window.sqlite?.["api-close"]); // undefined
```

The final `undefined` means `api-close` has left [this window's list of open connections](/api#window-sqlite). Reopen the same name to read the saved file.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
