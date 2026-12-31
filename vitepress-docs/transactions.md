---
description: Import a batch of contacts with db.transaction. Commit their records and log entries together, then try a rollback.
---

# Transactions

Your next import contains two new contacts, Bob and Carol. Each needs an entry in the import log. If the import stops halfway, you want the address book exactly as it was. A **transaction** lets you save the whole batch or discard it.

## Commit the import in one transaction {#commit}

Use Alice’s [address book](/opening) as your starting point. Before the transaction starts, we’ll copy Alice from `main.users` into `temp.users` and add her entry to `temp.logs`. While these temporary tables exist, `users` and `logs` refer to them. Both disappear when you close the database, so you can repeat the exercise safely.

::: details Starting here? Save the sample contact once
[Set up Vite and its two headers](/getting-started#setup-http-headers). Run this in `src/main.js` and look for Alice in the console.

<!--@include: ./.vitepress/FirstQuery.md-->

:::

Replace `src/main.js` with this module. Inside the callback, use **`tx.exec` and `tx.query`**. The outer connection queues work until the callback finishes. Awaiting `db.exec` or `db.query` inside it can leave both waiting for each other.

```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  await db.exec(`
    CREATE TEMP TABLE users AS
      SELECT id, username
      FROM main.users WHERE id = 1;
    CREATE TEMP TABLE logs (user_id INTEGER);
    INSERT INTO logs SELECT id FROM users;
  `);

  const batch = [
    [2, "Bob"],
    [3, "Carol"],
  ];
  const counts = await db.transaction(async (tx) => {
    for (const [id, name] of batch) {
      await tx.exec(
        `INSERT INTO temp.users
         VALUES (?, ?)`,
        [id, name],
      );
      await tx.exec(
        `INSERT INTO temp.logs
         VALUES (?)`,
        [id],
      );
    }
    return tx.query(`
      SELECT COUNT(*) AS total FROM logs
    `);
  });

  console.log(counts);
  const rows = await db.query(`
    SELECT username FROM users ORDER BY id
  `);
  console.log(rows);
} finally {
  await db.close();
}
```

The callback counts three log entries, one for Alice and two for the new contacts. When the callback resolves, SQLite commits the import and `db.transaction` returns the count query’s result. The next query sees all three contacts.

```text
[{ total: 3 }]
[
  { username: "Alice" },
  { username: "Bob" },
  { username: "Carol" }
]
```

## Test a rollback {#rollback}

What if you cancel after writing Bob’s contact and log entry but before adding Carol? Throw an error inside the callback and catch it outside `db.transaction`. That lets `db.transaction` roll back both writes before it rethrows the error. Catching and suppressing the error inside the callback could let SQLite commit the changes.

::: details Run the complete rollback example

Replace `src/main.js` with this version. It creates fresh temporary tables with Alice and her log entry before starting the transaction.

```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  await db.exec(`
    CREATE TEMP TABLE users AS
      SELECT id, username
      FROM main.users WHERE id = 1;
    CREATE TEMP TABLE logs (user_id INTEGER);
    INSERT INTO logs SELECT id FROM users;
  `);

  const cancelled = new Error("Cancel this import");
  try {
    await db.transaction(async (tx) => {
      await tx.exec(
        `INSERT INTO temp.users
         VALUES (?, ?)`,
        [2, "Bob"],
      );
      await tx.exec(
        `INSERT INTO temp.logs
         VALUES (?)`,
        [2],
      );
      throw cancelled;
    });
  } catch (error) {
    if (error !== cancelled) throw error;
  }
  const rows = await db.query(`
    SELECT username FROM users ORDER BY id
  `);
  console.log(rows);
  const counts = await db.query(`
    SELECT COUNT(*) AS total FROM logs
  `);
  console.log(counts);
} finally {
  await db.close();
}
```

:::

Only Alice and her log entry remain. The rollback undid both writes for Bob. Carol’s turn never came.

```text
[{ username: "Alice" }]
[{ total: 1 }]
```

For a batch containing just Bob, compare what stays in the temporary tables when the callback resolves or throws.

![If the callback resolves, the tables contain Alice, Bob and two log entries. If it throws, only Alice and her log entry remain.](/diagrams/rollback.svg)

Even the successful import changed only the temporary tables. [Reopen the address book](/storage#check-persistence) to verify that only Alice remains in the sample file.
