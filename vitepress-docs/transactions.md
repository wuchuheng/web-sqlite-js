---
description: Group SQLite writes with db.transaction in JavaScript. Try working examples of a successful commit and an automatic rollback on error.
---

# Transactions

Suppose a new account needs two records, a user and a log entry. A transaction keeps them together. If the second write fails, the first can be undone as well.

Start with Alice and her log entry. Both examples add Bob and his log entry. The outcome depends on how the callback passed to `db.transaction` finishes.

![Resolving the callback commits Bob and his log, while throwing rolls back both changes and leaves only Alice and her log](/diagrams/rollback.svg)

| Callback            | Users afterward | Log entries |
| ------------------- | --------------- | ----------- |
| [Resolves](#commit) | Alice, Bob      | 2           |
| [Throws](#rollback) | Alice           | 1           |

## Commit two writes {#commit}

Paste this complete module into a [configured Vite app](/getting-started#usage). The temporary tables start fresh on every run. The callback returns Bob's name, and `db.transaction` gives it back to your app after the commit.

```js
import openDB from "web-sqlite-js";

const db = await openDB("transaction-example");
try {
  await db.exec(`
    CREATE TEMP TABLE users (id INTEGER PRIMARY KEY, username TEXT);
    CREATE TEMP TABLE logs (user_id INTEGER, action TEXT);
    INSERT INTO users VALUES (1, 'Alice');
    INSERT INTO logs VALUES (1, 'Created');
  `);

  const name = await db.transaction(async (tx) => {
    await tx.exec("INSERT INTO users VALUES (?, ?)", [2, "Bob"]);
    await tx.exec("INSERT INTO logs VALUES (?, ?)", [2, "Created"]);
    const rows = await tx.query("SELECT username FROM users WHERE id = ?", [2]);
    return rows[0].username;
  });
  console.log(name);
  console.log(await db.query("SELECT username FROM users ORDER BY id"));
  console.log(await db.query("SELECT COUNT(*) AS total FROM logs"));
} finally {
  await db.close();
}
```

Expected console output after the commit.

```text
Bob
[{ username: "Alice" }, { username: "Bob" }]
[{ total: 2 }]
```

Use **`tx.exec` and `tx.query` inside the callback**. Calling and awaiting `db.exec` or `db.query` there can stall the transaction because the outer connection queues work until the callback finishes.

## Test a rollback {#rollback}

Run this module on its own in a [configured Vite app](/getting-started#usage). It creates both temporary tables, adds Alice and her log, then deliberately throws after both of Bob's writes. Catch the error **outside** the callback so SQLite rolls back the transaction first.

```js
import openDB from "web-sqlite-js";

const db = await openDB("transaction-example");
try {
  await db.exec(`
    CREATE TEMP TABLE users (id INTEGER PRIMARY KEY, username TEXT);
    CREATE TEMP TABLE logs (user_id INTEGER, action TEXT);
    INSERT INTO users VALUES (1, 'Alice');
    INSERT INTO logs VALUES (1, 'Created');
  `);

  const cancelled = new Error("Cancel this change");
  try {
    await db.transaction(async (tx) => {
      await tx.exec("INSERT INTO users VALUES (?, ?)", [2, "Bob"]);
      await tx.exec("INSERT INTO logs VALUES (?, ?)", [2, "Created"]);
      throw cancelled;
    });
  } catch (error) {
    if (error !== cancelled) throw error;
  }
  console.log(await db.query("SELECT username FROM users ORDER BY id"));
  console.log(await db.query("SELECT COUNT(*) AS total FROM logs"));
} finally {
  await db.close();
}
```

Expected console output after the rollback.

```text
[{ username: "Alice" }]
[{ total: 1 }]
```

Alice's rows survive because they were written before the transaction. Bob's rows disappear because they were written inside it. Closing the connection then discards both temporary tables.

See [`db.transaction`](/api#db-transaction-fn) for the callback type, or [try a stored table](/storage#check-persistence) that survives a reload.
