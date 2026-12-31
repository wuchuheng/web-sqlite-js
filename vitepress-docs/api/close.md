---
description: Close the SQLite Worker, release a database name and keep the file for the next session.
---

# db.close

Close the connection and release its name. The database files stay in storage.

`close(): Promise<void>`

**Returns** a promise that resolves with no value once the worker has closed the database and the library has released the name. Use `await db.close()` before [reopening the saved database under the same name](/api/open-db).

After a successful close, calling `close()` again on the old connection has no effect, even if you’ve opened a new connection under the same name.

**Errors** during worker communication can reject the promise. If the worker reports a nonfatal close error, the name stays reserved. Retry `await db.close()` on the same connection before reopening the database.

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

When the library provides `window.sqlite`, the final `undefined` means `api-close` has left [this window's list of open connections](/api#window-sqlite).

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
