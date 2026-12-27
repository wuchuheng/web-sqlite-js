---
description: Apply versioned SQLite schema migrations in the browser, preserve existing user data and test releases before deployment.
---

# Database Migrations {#releases-versioned-migrations}

Your app already stores usernames. A new feature needs a role for every user, including people who ran the old app. A **migration** changes the table while keeping their rows.

Pass the complete history in `openDB`'s `releases` option. Each browser applies the versions it needs the next time your app opens that database. These version numbers describe your schema and are independent of the version of the npm package.

## What do release and dev mean? {#release-and-dev}

The version number identifies a step in one database's history. **Mode** tells you how that step was created. **Current** tells you which file the app is reading and writing. Both modes can be current, and both allow normal SQL writes.

|              | `release`                                                                    | `dev`                                                                                    |
| ------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Created by   | The app passes its migration history to `openDB(name, { releases })`.        | A developer calls `db.devTool.release(config)` or uses the extension's migration editor. |
| Purpose      | Apply the same upgrade on each installation when the app opens the database. | Try a change on a local copy using this browser's data.                                  |
| Example file | `1.1.0.sqlite3`                                                              | `1.2.0.dev.sqlite3`                                                                      |
| Rollback     | The latest formal release is the earliest allowed rollback target.           | Returning to an earlier version deletes the newer development copies and their rows.     |

The name `db.devTool.release()` can be surprising. It creates a **development copy** and immediately switches the app to it. The app's `releases` array defines formal migrations. Keep the SQL in shipped entries unchanged, even as the app continues to edit the rows.

Each migration has a required `migrationSQL` and an optional `seedSQL`. On a new version, SQLite runs the migration first, then the seed in the same transaction. The seed describes initial writes. The rows in a version file can also include data written later by the app.

::: tip Only want to test a seed?
In the [2.4 beta](/api#beta-inspection), `db.devTool.previewSeed(sql)` runs the supplied SQL on a temporary in-memory copy of the **current** database. It discards the copy, leaves the active version unchanged and creates no history entry. It does not run a pending migration first.
:::

## Upgrade a table {#usage}

<span id="_1-declare-immutable-releases-at-startup"></span>

After [Quick Start](/getting-started), replace the entry module with the example below. It opens a separate database called `migration-example`, so your Quick Start table stays untouched.

![The base database is copied to version 1.0.0 with Alice, then to version 1.1.0 with her new role. A separate release.sqlite3 file tracks the versions.](/diagrams/migrations.svg)

Follow Alice across the copies. The first migration creates the table, its seed inserts Alice and the second migration gives her the default role `reader`.

```js
import openDB from "web-sqlite-js";

const db = await openDB("migration-example", {
  releases: [
    {
      version: "1.0.0",
      migrationSQL:
        "CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT)",
      seedSQL: "INSERT INTO users VALUES (1, 'Alice')",
    },
    {
      version: "1.1.0",
      migrationSQL: "ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'reader'",
    },
  ],
});
try {
  console.log(await db.query("SELECT username, role FROM users ORDER BY id"));
} finally {
  await db.close();
}
```

Expected result on the first open and after a reload.

```json
[{ "username": "Alice", "role": "reader" }]
```

### Simulate an existing user upgrading

1. Change the name to a fresh one such as `upgrade-test`. Keep only the `1.0.0` entry. Query `SELECT username FROM users` and run the module. Expect `[{ username: "Alice" }]`.
2. Keep `upgrade-test` as the name. Restore the `1.1.0` entry and the two-column query. Run the module again. Alice now has a role.
3. Reload with both entries still present. You should see one Alice. The library skips migrations that are already recorded.

## Validation rules

- Use three numbers separated by dots, with no leading zeros. The base identifier is `default` in 2.3.1 and 2.4.0-beta.0. Starting in 2.4.0-beta.1, `0.0.0` is reserved. Use `0.0.1` or higher for your first migration.
- Keep versions unique and in strictly increasing order. Add new migrations at the end.
- Keep earlier entries and their SQL unchanged. If the default role changes in a future app version, append a new migration. Changing an old seed would leave people who already ran it with different data.

See [`ReleaseConfig`](/api#releaseconfig) for the fields of each entry.

## What happens during an upgrade {#behavior-notes}

For each new version, the library copies the previous database and runs the migration and optional seed in one transaction on the copy. It records all versions added by this `openDB` call in a separate metadata transaction.

If a migration statement fails, the library attempts to roll back the failed copy and remove its file. The batch's metadata changes roll back together. Versions recorded before this attempt remain in the history.

::: tip If an upgrade fails
A file from an earlier step in the same batch can remain on disk even though its version was never recorded. Preserve the files. [Check the error and the release list](/troubleshooting#migrations) before retrying.
:::

### OPFS layout {#opfs-layout}

The example creates these files in [browser storage](/storage) with **2.3.1** or **2.4.0-beta.0**.

```text
migration-example.sqlite3/
  release.sqlite3   # Version metadata
  default.sqlite3   # Base database
  1.0.0.sqlite3     # Original schema
  1.1.0.sqlite3     # Schema with the role column
```

The app now reads and writes `1.1.0.sqlite3`. `release.sqlite3` holds the version history. Allow for the space required by each full copy when migrating a large database.

### New storage layout in 2.4.0-beta.1 {#version-files}

::: warning Breaking change for existing databases
The new layout opens a **separate database** for the same name. It leaves the old `migration-example.sqlite3/` directory untouched. There is no automatic file migration or data import. Back up important data using the original library before switching. Opening the new database with the same migrations recreates the schema and seed data only.
:::

`openDB("migration-example")` and `openDB("migration-example.sqlite3")` both use this layout.

```text
migration-example/
  metadata.sqlite3
  versions/
    0.0.0.sqlite3
    1.0.0.sqlite3
    1.1.0.sqlite3
```

`0.0.0` is the built-in starting point. You can store rows in it before creating your first migration. The library records it with mode `release` and no migration or seed SQL. Both the app and DevTools must choose a higher version for a new migration. If an older app explicitly used `0.0.0` as a user migration, update the configuration for the new layout before opening it.

## Development versions {#dev-versions}

Want to try a `color` column before shipping it? Use a disposable database with exactly the two releases from [Upgrade a table](#usage). Put the following snippet after the query inside that example's `try` block.

::: warning Rollback deletes development data
Use a test database. On **2.3.1**, complete the example on one connection. Reopening with a development version active can open an empty file. **2.4.0-beta.0 and later** reopen the active development copy, including its writes. Rolling back to `1.1.0` removes every newer development copy **including any rows you added to those copies**. You cannot roll back below the latest published database release.
:::

```js
await db.devTool.release({
  version: "1.2.0",
  migrationSQL: "ALTER TABLE users ADD COLUMN color TEXT DEFAULT 'blue'",
});
try {
  console.log(await db.query("SELECT color FROM users")); // [{ color: "blue" }]
} finally {
  await db.devTool.rollback("1.1.0");
}
console.log(await db.query("SELECT role FROM users")); // [{ role: "reader" }]
```

![A development copy of 1.1.0 adds a color column. Rollback deletes 1.2.0.dev.sqlite3 and reopens 1.1.0.sqlite3.](/diagrams/development.svg)

The first query sees `blue` because [`release`](/api#db-devtool-release-config) switched to the development copy. The second sees `reader` because [`rollback`](/api#db-devtool-rollback-version) reopened the published copy.

### Ship a change tested in dev {#ship-a-migration}

Suppose the latest formal release is `1.1.0` and you are testing `1.2.0`. The 2.4 beta blocks an upgrade while a development copy is active, even when the incoming release has the same version number as the development copy.

1. Save the migration SQL, optional seed and any development data you need. In the beta, inspect the current version and its history with [`getInfo()` and `getReleases()`](/api#beta-inspection).
2. If necessary, reopen with the previous release list. Call `await db.devTool.rollback("1.1.0")` on the test database. This removes the development copy. Then call `await db.close()`.
3. Append the tested `1.2.0` configuration to the app's complete `releases` list and reopen. The library builds the formal copy from `1.1.0`. Rows written only to the development copy do not transfer.
4. Test both an upgrade from a populated `1.1.0` and a fresh installation before shipping.
