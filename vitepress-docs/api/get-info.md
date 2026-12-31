---
description: Identify the active OPFS database, migration, library build and SQLite engine version.
---

# db.devTool.getInfo

`getInfo(options?: SqlLogOptions): Promise<DatabaseInfo>`

Pass an optional [log role](/api/on-log#role) to label the internal SQLite version query.

`getInfo()` identifies the active database and reports its migration version, the library version and the SQLite engine version. These three versions can change independently.

| Field            | Meaning                                                                                                                 |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `filename`       | The OPFS directory name. `openDB()` removes one trailing `.sqlite3` from the supplied name if present.                  |
| `version`        | The active migration version, initially `0.0.0`. Switching to a development copy or rolling back can change this value. |
| `mode`           | `release` for the initial database or an app-defined release. `dev` for a local development copy.                       |
| `libraryVersion` | The version of `web-sqlite-js` that opened this connection.                                                             |
| `sqliteVersion`  | The SQLite engine version returned by `SELECT sqlite_version()`.                                                        |

Call `getInfo()` while the connection is open. The promise rejects if the Worker cannot query the metadata database.

## Example

The output shown assumes a fresh `api-info` database with no migrations.

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-info");
try {
  const info = await db.devTool.getInfo();
  console.log(info.filename, info.version, info.mode);
  // api-info 0.0.0 release
} finally {
  await db.close();
}
```

To check both the library and SQLite engine versions, replace the log line with `console.log(info.libraryVersion, info.sqliteVersion)`.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
