---
description: Identify the active OPFS database, migration, library build and SQLite engine version.
---

# db.devTool.getInfo

`getInfo(): Promise<DatabaseInfo>`

`getInfo()` reports the open connection. Its three version fields can change independently.

| Field            | Meaning                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| `version`        | The active migration, initially `0.0.0`. Switching to a development copy or rolling back changes this value. |
| `libraryVersion` | The version of `web-sqlite-js` that opened this connection.                                                  |
| `sqliteVersion`  | The SQLite engine version returned by `SELECT sqlite_version()`.                                             |

The same result includes the OPFS directory name in `filename` and the active copy's `mode` (`release` or `dev`).

Read this while the connection is open. The request rejects if the Worker cannot read the current database.

## Example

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

On a fresh database, `0.0.0` tells you no migration has run yet. To check the installed package and SQLite engine together, replace the log line with `console.log(info.libraryVersion, info.sqliteVersion)`. Both values come from the running app.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
