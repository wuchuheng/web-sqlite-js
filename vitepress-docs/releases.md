---
description: Apply versioned SQLite schema migrations in the browser, preserve existing user data and test releases before deployment.
---

# Database Migrations {#releases-versioned-migrations}

Your app already stores usernames. A new feature needs a role for every user, including people who ran the old app. A **migration** changes the table while keeping their rows.

Pass the complete history in `openDB`'s `releases` option. Each browser applies the versions it needs the next time your app opens that database. These version numbers describe your schema and are independent of the npm package version.

This guide uses `web-sqlite-js@2.4.0-beta.1`. If your app already stores data with an earlier build, [check the new storage layout](#version-files) before upgrading.

## What do release and dev mean? {#release-and-dev}

Each database starts at **`0.0.0`** in `release` mode. You can write rows before adding your first migration. **Mode** tells you how a version was created. **Current** marks the one file the app is reading and writing.

|              | `release`                                                                    | `dev`                                                                                    |
| ------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Created by   | The app passes its migration history to `openDB(name, { releases })`.        | A developer calls `db.devTool.release(config)` or uses the extension's migration editor. |
| Purpose      | Apply the same upgrade on each installation when the app opens the database. | Try a change on a local copy using this browser's data.                                  |
| Example file | `1.1.0.sqlite3`                                                              | `1.2.0.dev.sqlite3`                                                                      |
| Rollback     | The latest formal release is the earliest allowed rollback target.           | Returning to an earlier version deletes the newer development copies and their rows.     |

Calling `db.devTool.release()` immediately switches the app to the **development copy**. Closing the database and reopening it with the same configuration restores that copy, including its writes. To switch back, [roll back](#dev-versions).

Each migration has a required `migrationSQL` and an optional `seedSQL`. On a new version, SQLite runs the migration first, then the seed in the same transaction. The seed describes initial writes. The rows in a version file can also include data written later by the app.

::: tip Only want to test a seed?
[`db.devTool.previewSeed(sql)`](/api#beta-inspection) runs the supplied SQL on a temporary in-memory copy of the **current** database. It discards the copy, leaves the active version unchanged and creates no history entry. It does not run a pending migration first.
:::

## Upgrade a table {#usage}

<span id="_1-declare-immutable-releases-at-startup"></span>

After [Quick Start](/getting-started), replace the entry module with the example below. It opens a separate database called `migration-example`, so your Quick Start table stays untouched.

![Version 0.0.0 is copied to 1.0.0 with Alice, then to 1.1.0 with her new role. A separate metadata.sqlite3 file tracks the versions.](/diagrams/migrations.svg)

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

- Use three numbers separated by dots, with no leading zeros. Both the app and DevTools reserve `0.0.0` for the base database. Use `0.0.1` or higher for your first migration.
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

`openDB("migration-example")` and `openDB("migration-example.sqlite3")` use the same directory in [browser storage](/storage). The example creates four files.

```text
migration-example/
  metadata.sqlite3     # Version history and locks
  versions/
    0.0.0.sqlite3      # Initial database
    1.0.0.sqlite3      # Original schema and Alice
    1.1.0.sqlite3      # Current database with the role column
```

Allow space for a full copy at each step. To see which version is active, call [`await db.devTool.getInfo()`](/api#beta-inspection).

### Upgrading to 2.4.0-beta.1 {#version-files}

::: warning Breaking storage change
Versions 2.3.1 and 2.4.0-beta.0 stored this database under `migration-example.sqlite3/`. The new layout leaves that directory untouched and opens a **separate database**. Back up your data with the original library before switching. Running the same migrations recreates the schema and seed data only. Transfer other rows separately.
:::

If an earlier app used `0.0.0` for a migration, assign that step a higher version in the new layout and keep the sequence strictly increasing. The initial version was previously called `default`.

## Development versions {#dev-versions}

Want to try a `color` column before shipping it? Use a disposable database with exactly the two releases from [Upgrade a table](#usage). Put the following snippet after the query inside that example's `try` block.

::: warning Rollback deletes development data
Rolling back to `1.1.0` removes every newer development copy **including any rows you added to those copies**. You can return to an earlier development copy or the latest formal release. If you have no app migrations yet, roll back to `0.0.0`.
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

Suppose the latest formal release is `1.1.0` and you are testing `1.2.0`. While a development copy is active, `openDB` rejects new formal releases, even one with the same version number as the development copy.

1. Save the migration SQL, optional seed and any development data you need. Inspect the current version and its history with [`getInfo()` and `getReleases()`](/api#beta-inspection).
2. If necessary, reopen with the previous release list. Call `await db.devTool.rollback("1.1.0")` on the test database. This removes the development copy. Then call `await db.close()`.
3. Append the tested `1.2.0` configuration to the app's complete `releases` list and reopen. The library builds the formal copy from `1.1.0`. Rows written only to the development copy do not transfer.
4. Test both an upgrade from a populated `1.1.0` and a fresh installation before shipping.
