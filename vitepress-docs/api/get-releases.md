---
description: List the database versions and inspect the SQL used to create each release or development copy.
---

# db.devTool.getReleases

`getReleases(): Promise<ReleaseInfo[]>`

`getReleases()` returns the history in creation order. Each entry includes `version`, `mode`, `migrationSQL` and `seedSQL`. The initial `0.0.0` entry has mode `release`, empty migration SQL and a null seed.

The call rejects if the migration history cannot be read. Use [getInfo](/api/get-info) to tell which version is active.

## Example

Before the first migration, the history contains only the initial release.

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

Which version created the `users` table in the [two-migration example](/releases#usage)? In that example, add `console.table(await db.devTool.getReleases())` inside the `try` block. Look for `CREATE TABLE` in the `migrationSQL` column of `1.0.0`. The next entry, `1.1.0`, adds Alice’s role.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
