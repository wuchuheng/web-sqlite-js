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

A new database starts at version `0.0.0`. For example, `openDB("users.sqlite3")` opens `users/versions/0.0.0.sqlite3` on first use. [See where the browser stores these files](/storage#where-the-data-lives).

If you omit `options.releases` or pass `[]`, `openDB` opens the active version without applying migrations.

To apply migrations, include all previously applied releases (except the reserved `0.0.0`) followed by the new releases. `openDB` checks the supplied history against the stored releases and applies only newer versions. If a development version is active, `openDB` rejects the request to apply new releases.

**Returns** a promise for a connection to the active database. The default and named `openDB` exports refer to the same function.

**Errors** include [missing shared memory](/troubleshooting#sharedarraybuffer), a [duplicate open](/troubleshooting#duplicate-open), unavailable storage and invalid migration history.

## Example

This module opens and closes its own connection. If your app already has `api-example` open in this window, run the SQL on the existing connection. Close it only when the last consumer finishes.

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

On a fresh database you should see `[{ id: 1, username: "Alice" }]`. That confirms you opened the file and read a row.

Reloading runs `INSERT OR IGNORE` again. Even a brand-new file would show Alice. To [test persistence](/blog/sqlite-after-reload), remove both `db.exec` calls and reload the same URL. This time the query must find the row you saved earlier.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
