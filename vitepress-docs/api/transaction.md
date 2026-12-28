---
description: Group SQLite writes, return the result after commit and recover when a callback throws.
---

# db.transaction

Group operations so they commit or roll back together.

`transaction<T>(fn: transactionCallback<T>): Promise<T>`

| Parameter | Meaning                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------- |
| `fn`      | An async function of type `(tx: Transaction) => Promise<T>`. Use the supplied `tx.exec` and `tx.query` inside it. |

**Returns** the callback result after commit.

**Errors** from the callback trigger a rollback and reject the promise. Catch errors outside the callback so SQLite can roll back. See [transaction and rollback examples](/transactions).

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

Await each `tx` operation inside the callback. Calling a saved transaction method after the callback finishes rejects with `Transaction is no longer active`. Awaiting the outer `db.query` or `db.exec` inside this callback can [stall the transaction](/troubleshooting#why-does-my-transaction-hang). The outer connection waits for the callback to finish.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
