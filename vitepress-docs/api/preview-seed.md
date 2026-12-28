---
description: Run seed SQL on a disposable copy of the current database before changing the active version.
---

# db.devTool.previewSeed

`previewSeed(seedSQL: string): Promise<void>`

`previewSeed(sql)` runs only the supplied SQL on an in-memory copy of the current main database. It discards the copy on success or failure. Temporary tables and pending migrations are outside this copy. The method resolves with no value on success. It rejects external attachments, `VACUUM INTO`, `PRAGMA` and unfinished transactions.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-seed");
try {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT)",
  );
  await db.exec("INSERT OR IGNORE INTO users VALUES (?, ?)", [1, "Alice"]);
  await db.devTool.previewSeed(
    "UPDATE users SET username = 'Sam' WHERE id = 1",
  );
  console.log(await db.query("SELECT username FROM users WHERE id = 1"));
  // [{ username: "Alice" }]
} finally {
  await db.close();
}
```

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
