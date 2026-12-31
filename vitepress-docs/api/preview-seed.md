---
description: Run seed SQL on a disposable copy of the current database before changing the active version.
---

# db.devTool.previewSeed

`previewSeed(seedSQL: string): Promise<void>`

`previewSeed(sql)` runs only the supplied SQL on an in-memory copy of the current main database. It resolves with no value on success and discards the copy on both success and failure. Finish any active transaction before starting a preview.

## Example

On a fresh database, the insert saves Alice. The preview changes her name to Sam. Which name will the final query return?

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
} finally {
  await db.close();
}
```

The query returns `[{ username: "Alice" }]`. Only the temporary copy ever contained Sam. The query reads the original file.

## Preview limits

The copy excludes temporary tables. Pending migrations do not run, so a seed that needs a new column will fail if that column is missing from the active version.

The method rejects empty or whitespace-only SQL and blocks `ATTACH`, `VACUUM INTO` and `PRAGMA`.

The preview fails if the script leaves a transaction open. Even an explicit `COMMIT` affects only the disposable copy.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
