---
description: Apply versioned SQLite schema migrations in the browser, preserve existing user data and test releases before deployment.
---

# Database Migrations {#releases-versioned-migrations}

Your app already stores usernames. A new feature needs a role for every user, including people who ran the old app. A **migration** changes the table while keeping their rows.

Pass the complete history in `openDB`'s `releases` option. Each browser applies the versions it needs the next time your app opens that database. These version numbers describe your schema and are independent of the version of the npm package.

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

- Use three numbers separated by dots, with no leading zeros. The library reserves `default` for the base database.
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

After the example finishes, the browser's [private storage](/storage) contains the following files.

```text
migration-example.sqlite3/
  release.sqlite3   # Version metadata
  default.sqlite3   # Base database
  1.0.0.sqlite3     # Original schema
  1.1.0.sqlite3     # Schema with the role column
```

The app now reads and writes `1.1.0.sqlite3`. `release.sqlite3` holds the version history. Allow for the space required by each full copy when migrating a large database.

## Development versions {#dev-versions}

Want to try a `color` column before shipping it? Use a disposable database with exactly the two releases from [Upgrade a table](#usage). Put the following snippet after the query inside that example's `try` block.

::: warning Rollback deletes development data
Run the entire snippet on the same open connection without reloading midway. Rolling back to `1.1.0` removes every newer development copy **including any rows you added to those copies**. You cannot roll back below the latest published database release.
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

The first query sees `blue` because [`release`](/api#db-devtool-release-config) switched to the development copy. The second sees `reader` because [`rollback`](/api#db-devtool-rollback-version) reopened the published copy. To ship the new column, add a new entry to the app's `releases` array and test the upgrade on a fresh database.
