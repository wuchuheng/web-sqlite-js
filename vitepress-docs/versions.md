---
description: Try a schema change on a development copy, check the active migration version and return to the published database.
---

# Version management

Alice’s profile needs a color setting. You want to see how a new column affects existing users before shipping a [database migration](/releases). Try it on a development copy of your local database.

![Alice is a reader in release 1.1.0. Development copy 1.2.0 adds blue as her default color. Rollback restores 1.1.0 and deletes the copy.](/diagrams/development.svg)

## Try a column on a copy {#try-copy}

Use the disposable database below. The example automatically rolls back to `1.1.0` after the first query, even if the query fails. **Rollback deletes all development copies newer than the target version and their data.** [Save a backup](/backup) before doing this with data you need.

```js
import openDB from "web-sqlite-js";

const db = await openDB("practice-versions", {
  releases: [
    {
      version: "1.1.0",
      migrationSQL: "CREATE TABLE users (name TEXT, role TEXT)",
      seedSQL: "INSERT INTO users VALUES ('Alice', 'reader')",
    },
  ],
});

try {
  await db.devTool.release(
    {
      version: "1.2.0",
      migrationSQL: "ALTER TABLE users ADD COLUMN color TEXT DEFAULT 'blue'",
    },
    "1.1.0",
  );
  try {
    console.log(await db.query("SELECT name, color FROM users"));
  } finally {
    await db.devTool.rollback("1.1.0", "1.2.0");
  }
  console.log(await db.query("SELECT * FROM users"));
} finally {
  await db.close();
}
```

The first query sees `[{ name: "Alice", color: "blue" }]`. After rollback, the second sees `[{ name: "Alice", role: "reader" }]`. The original file still has just the two columns you started with.

## Which copy is active?

[`release()`](/api/release) switches the app to the development copy. If you reload with the same configuration before you [roll back](/api/rollback), the app reopens that copy. To check which copy is active in the example, put this line before each query.

```js
console.log(await db.devTool.getInfo());
```

Check `mode` and `version`. You’ll see `dev` at `1.2.0` before the first query and `release` at `1.1.0` before the second.

In the example, the last argument to both `release()` and `rollback()` is the version you expect to be active before the switch. For example, `rollback("1.1.0", "1.2.0")` returns to `1.1.0` only if `1.2.0` is active. If the active version differs from the expected version, the switch fails. Inspect the [version history](/api/get-releases) before trying again.

After a successful rollback, the example closes the connection with the latest formal release active. Before shipping the color column, make sure you’ve returned to that release and closed the connection. Then append the tested migration to the [app’s migration list](/releases#usage). Each installation will apply the SQL to its own data.
