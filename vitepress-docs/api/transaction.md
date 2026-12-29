---
description: Group SQLite writes, return the result after commit and recover when a callback throws.
---

# db.transaction

Group operations so they commit or roll back together.

`transaction<T>(fn: transactionCallback<T>): Promise<T>`

| Parameter | Meaning                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------- |
| `fn`      | An async function of type `(tx: Transaction) => Promise<T>`. Use the supplied `tx.exec` and `tx.query` inside it. |

Await each operation on `tx` inside the callback. The outer connection queues `db.exec` and `db.query` until the callback finishes. Awaiting either there can [stall the transaction](/troubleshooting#why-does-my-transaction-hang).

**Returns** the callback result after commit.

**Errors** from the callback trigger a rollback and reject the promise. Catch errors outside the callback so SQLite can roll back.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-example");
try {
  await db.exec(
    "CREATE TEMP TABLE users (id INTEGER PRIMARY KEY, username TEXT)",
  );
  const name = await db.transaction(async (tx) => {
    await tx.exec("INSERT INTO users VALUES (?, ?)", [1, "Alice"]);
    const rows = await tx.query("SELECT username FROM users WHERE id = ?", [1]);
    return rows[0].username;
  });
  console.log(name); // Alice
} finally {
  await db.close();
}
```

The callback reads Alice before commit. The caller gets her name after commit. Calling a saved `tx` method after the callback finishes rejects with `Transaction is no longer active`.

[Try a rollback by throwing inside the callback](/transactions#rollback).

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
