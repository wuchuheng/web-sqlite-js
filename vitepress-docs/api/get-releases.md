---
description: List the database versions and inspect the SQL used to create each release or development copy.
---

# db.devTool.getReleases

`getReleases(): Promise<ReleaseInfo[]>`

`getReleases()` returns the history in creation order. Each entry includes `version`, `mode`, `migrationSQL` and `seedSQL`. The initial `0.0.0` entry has mode `release`, empty migration SQL and a null seed.

The call rejects if the migration history cannot be read. Use [getInfo](/api/get-info) to tell which version is active.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-history");
try {
  const history = await db.devTool.getReleases();
  console.log(history.map(({ version, mode }) => [version, mode]));
  // [["0.0.0", "release"]]
} finally {
  await db.close();
}
```

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
