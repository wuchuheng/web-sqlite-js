---
description: Apply versioned SQLite schema migrations in the browser, preserve existing user data and test releases before deployment.
---

# Database Migrations {#releases-versioned-migrations}

The address book saved Alice’s email. Now you want to store a phone number as well. How can you give returning users a new column and keep the contacts they already saved?

Give `openDB` a list of **migrations**. Each describes a change to your tables. When the app opens a database, the library applies any steps that file still needs.

## Upgrade a table {#usage}

<span id="_1-declare-immutable-releases-at-startup"></span>

Use a separate database called `contacts-upgrade` to practice the upgrade. It starts with the same sample contact and leaves your [Quick Start address book](/getting-started#usage) untouched.

Replace `src/main.js` in your [Vite project](/getting-started#setup-http-headers) with this module. Version `1.0.0` creates the original address book and adds Alice with `seedSQL`. Version `1.1.0` adds an optional phone number.

```js
import openDB from "web-sqlite-js";

const db = await openDB("contacts-upgrade", {
  releases: [
    {
      version: "1.0.0",
      migrationSQL: `
        CREATE TABLE users (
          id INTEGER PRIMARY KEY,
          username TEXT,
          email TEXT
        )
      `,
      seedSQL: `
        INSERT INTO users VALUES
          (1, 'Alice', 'alice@example.com')
      `,
    },
    {
      version: "1.1.0",
      migrationSQL: `
        ALTER TABLE users ADD COLUMN phone TEXT
      `,
    },
  ],
});

try {
  const rows = await db.query(
    `SELECT email, phone
     FROM users WHERE id = ?`,
    [1],
  );
  console.log(rows);
} finally {
  await db.close();
}
```

In the browser console, look for Alice’s original email and a `null` value for `phone`. Reload and look for the same row again.

```json
[{ "email": "alice@example.com", "phone": null }]
```

### Simulate an existing user upgrading

A fresh install applies both versions in one call to `openDB`. To test an upgrade, run the module on two separate visits.

1. Use a fresh name such as `upgrade-test`. Keep only the `1.0.0` entry. Remove `, phone` from the `SELECT` list and run the module. You’ll see Alice’s email.
2. Keep the same database name. Restore the `1.1.0` entry and the two-column query. Run the module again. Only `1.1.0` runs. Alice keeps her email and her new `phone` field is `null`.
3. Reload with both entries still present. The query returns the same row without rerunning either migration or inserting Alice again.

## How to add the next migration {#validation-rules}

Choose version numbers for your **database schema**. The npm package has its own version.

- Use three numbers separated by dots, with no leading zeros. The library reserves `0.0.0` for the initial database, so start at `0.0.1` or higher.
- Keep [release entries](/api#releaseconfig) unique and in increasing order.
- Append each change to the list. Keep shipped entries unchanged. Editing either `migrationSQL` or `seedSQL` can cause an SQL mismatch when an existing user reopens the database.

## What happens during an upgrade {#behavior-notes}

For each new version, the library copies the previous database. It runs the migration and optional seed on that copy, in one transaction. A separate metadata transaction records the whole batch of versions added by this `openDB` call.

![Version 1.0.0 adds Alice to a copy of the initial file. Version 1.1.0 keeps her email and adds a phone field.](/diagrams/migrations.svg)

If a statement fails, the library attempts to roll back the failing step and remove its copy. The batch’s metadata rolls back together. A file from an earlier step in that batch can remain on disk. Keep the files and [check the error and history](/troubleshooting#migrations) before retrying.

### Find the files {#opfs-layout}

The example creates four files in [browser storage](/storage). Allow room for a full copy at each step.

```text
contacts-upgrade/
  metadata.sqlite3     # Version history and locks
  versions/
    0.0.0.sqlite3      # Initial database
    1.0.0.sqlite3      # Original schema and Alice
    1.1.0.sqlite3      # New phone column
```

<span id="version-files"></span>

Before changing an important database, [save a backup](/backup). On an open connection, [`await db.devTool.getInfo()`](/api/get-info) tells you which version you are about to save.

## Test a change before shipping {#dev-versions}

<span id="release-and-dev"></span>

An entry in the app’s `releases` list creates a formal `release`. You can also [try the SQL on a development copy](/versions) in your own browser. Reloading with the same release list reopens that `dev` copy. While it’s active, `openDB` rejects new formal releases.

<span id="ship-a-migration"></span>

If a development copy is still active, save any data you need from it and any other development copies. **[Rolling back to the latest release](/api/rollback) deletes all development copies newer than that release and their rows.** Once you’ve rolled back, close the connection.

With the latest release active and the connection closed, append the migration to the app’s `releases` list. Test both a fresh install and an upgrade.
