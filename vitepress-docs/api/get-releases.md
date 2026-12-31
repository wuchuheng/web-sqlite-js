---
description: List the database versions and inspect the SQL used to create each release or development copy.
---

# db.devTool.getReleases

`getReleases(options?: SqlLogOptions): Promise<ReleaseInfo[]>`

Pass an optional [log role](/api/on-log#role) to label the internal release history query.

`getReleases()` lists releases and development copies in creation order. Each entry includes `version`, `mode` (`release` or `dev`), `migrationSQL` and `seedSQL`. If a release omits the seed script, `seedSQL` is `null`.

The call rejects if the migration history cannot be read. Use [getInfo](/api/get-info) to tell which version is active.

## Example

On a fresh `api-history` database, the only entry is the initial release (`0.0.0`). Its `migrationSQL` is an empty string and its `seedSQL` is `null`.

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

To see which version created the `users` table, add `console.table(await db.devTool.getReleases())` inside the `try` block of the [two-migration example](/releases#usage) for `contacts-upgrade`.

In the `migrationSQL` column, look for `CREATE TABLE users` in version `1.0.0`. That version’s `seedSQL` inserts Alice. Version `1.1.0` uses `ALTER TABLE` to add the optional `phone` column.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
