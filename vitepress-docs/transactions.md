---
description: Group SQLite writes with db.transaction in JavaScript. Try working examples of a successful commit and an automatic rollback on error.
---

# Transactions

Alice has an account and a log entry. Now Bob signs up. The app needs to save his account and a record of its creation.

What should happen if the app cancels Bob’s signup just after the two inserts finish? Run the signup once, then change how the callback ends.

## Commit two writes in a transaction {#commit}

Paste this module into a [configured Vite app](/getting-started#usage). It sets up Alice in two temporary tables before it starts Bob’s transaction. Look for Bob’s name in the console and count the log entries.

Use **`tx.exec` and `tx.query` inside the callback**. Calling and awaiting `db.exec` or `db.query` there can stall the transaction because the outer connection queues work until the callback finishes.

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

The callback returned Bob’s name. Once the transaction committed, the app received that name and read the two tables again.

```text
Bob
[{ username: "Alice" }, { username: "Bob" }]
[{ total: 2 }]
```

## Test a rollback {#rollback}

Take the same two inserts. This time the callback ends with `throw cancelled` immediately after the second insert. Both writes finished. Will Bob still appear when you read the table?

Run the module below on its own. It sets up the same starting rows so you can try this even if you skipped the first run. Catch the error **outside** the callback so the transaction can roll back first.

::: details Run the complete rollback example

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

:::

Compare the result with the first run. Both of Bob’s rows are gone.

```text
[{ username: "Alice" }]
[{ total: 1 }]
```

Alice’s rows survive because the app wrote them before the transaction started. Follow the two ways out of Bob’s callback in the diagram. The decision comes after the writes.

![Resolving the callback commits Bob and his log, while throwing rolls back both changes and leaves only Alice and her log](/diagrams/rollback.svg)

| Callback            | Users afterward | Log entries |
| ------------------- | --------------- | ----------- |
| [Resolves](#commit) | Alice, Bob      | 2           |
| [Throws](#rollback) | Alice           | 1           |

Both examples use temporary tables. Closing the connection discards them, so every run starts fresh.

See [`db.transaction`](/api/transaction) for the callback type, or [try a stored table](/storage#check-persistence) that survives a reload.
