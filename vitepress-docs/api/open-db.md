---
description: Open a named OPFS database, configure migration history and release a connection in a browser.
---

# openDB

Open or create a database in the browser's [private file system](/storage).

`openDB(filename: string, options?: OpenDBOptions): Promise<DBInterface>`

| Parameter                                                                          | Meaning                                                                                                                                                     |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <span id="filename-string"></span>`filename`                                       | Required database name. The library trims whitespace and removes one trailing `.sqlite3`. The resulting name must be a valid, nonempty OPFS directory name. |
| <span id="options-releases-releaseconfig-debug-boolean"></span>`options.releases?` | [ReleaseConfig](/api#releaseconfig) array, in ascending version order.                                                                                      |
| `options.debug?`                                                                   | Boolean. Set to `true` for [console SQL logs](/debugging).                                                                                                  |

A new database starts at version `0.0.0`. For example, `openDB("users.sqlite3")` opens `users/versions/0.0.0.sqlite3` on first use. If you are upgrading from 2.3.1 or 2.4.0-beta.0, [the storage layout has changed](/releases#version-files). Existing rows stay in the old directory.

**Returns** a promise for a connection to the active database. The default and named `openDB` exports refer to the same function.

**Errors** include [missing shared memory](/troubleshooting#sharedarraybuffer), a [duplicate open](/troubleshooting#duplicate-open), unavailable storage and invalid migration history.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-example");
try {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT)",
  );
  await db.exec("INSERT OR IGNORE INTO users VALUES (?, ?)", [1, "Alice"]);
  console.log(await db.query("SELECT * FROM users WHERE id = 1"));
} finally {
  await db.close();
}
```

The first run and a reload both print `[{ id: 1, username: "Alice" }]`. If your app already has this database open, reuse that connection until the last consumer finishes.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
