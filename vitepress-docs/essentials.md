---
description: Create, read, update and delete SQLite rows in JavaScript. Bind SQL parameters and inspect results with db.exec and db.query.
---

# Working with SQLite

Learn the four common operations on a row, often called **CRUD**. You'll create Alice's contact, read it, update her email and delete the contact.

## Open and close a database {#open-and-close}

[`openDB`](/api#opendb-filename-options) takes a database name and returns a promise. Use `await` to get the connection before running SQL. In the code below, `db` is that connection and `users` is a table inside it.

| Task         | SQL      | JavaScript result                            |
| ------------ | -------- | -------------------------------------------- |
| Create a row | `INSERT` | `db.exec` returns write metadata             |
| Read rows    | `SELECT` | `db.query` returns an array                  |
| Update a row | `UPDATE` | `db.exec` reports how many rows matched      |
| Delete a row | `DELETE` | `db.exec` reports how many rows were deleted |

In an app, share one connection until you're done and then await `db.close()`. Opening `address-book` and `address-book.sqlite3` at the same time would open the same database twice and cause a [duplicate-open error](/troubleshooting#duplicate-open).

In [Quick Start](/getting-started#usage), the app waits for the insert to finish before it reads Alice. A worker runs both statements. The database file stays in [the browser’s private storage](/storage).

![The app awaits db.exec to save Alice and then calls db.query to read her row through the SQLite worker](/diagrams/query.svg)

## Run all four operations {#execute}

After [setting up the headers](/getting-started#setup-http-headers), replace your Vite entry module with this complete example. The [temporary table](https://www.sqlite.org/tempfiles.html#temp_databases) belongs to this connection. It disappears on close, so you can repeat the exercise without changing the saved user in Quick Start.

```js
import openDB from "web-sqlite-js";

const db = await openDB("address-book");
try {
  await db.exec(`
    CREATE TEMP TABLE users (
      id INTEGER PRIMARY KEY,
      username TEXT,
      email TEXT
    )
  `);

  // Create
  await db.exec("INSERT INTO users VALUES (?, ?, ?)", [
    1,
    "Alice",
    "alice@example.com",
  ]);

  // Read
  const findAlice = () =>
    db.query("SELECT email FROM users WHERE username = $name", {
      $name: "Alice",
    });
  console.log("Before", await findAlice());

  // Update
  await db.exec("UPDATE users SET email = ? WHERE id = ?", [
    "alice@work.example",
    1,
  ]);
  console.log("After update", await findAlice());

  // Delete
  await db.exec("DELETE FROM users WHERE id = ?", [1]);
  console.log("After delete", await findAlice());
} finally {
  await db.close();
}
```

Compare the three console entries. Each call to `findAlice()` runs a fresh query.

| Console label | Rows                                |
| ------------- | ----------------------------------- |
| Before        | `[{ email: "alice@example.com" }]`  |
| After update  | `[{ email: "alice@work.example" }]` |
| After delete  | `[]`                                |

The `WHERE id = ?` condition limits each change to one contact. Without a `WHERE` clause, an update or delete affects every row in the table.

## Parameter binding {#parameter-binding}

To find Alice by name, pass her name **separately** from the SQL. Both forms below produce the same query. The named form is the one used by `findAlice()`.

| Style      | SQL condition            | Second argument      |
| ---------- | ------------------------ | -------------------- |
| Positional | `WHERE username = ?`     | `["Alice"]`          |
| Named      | `WHERE username = $name` | `{ $name: "Alice" }` |

With multiple `?` placeholders, order matters. In the update above, the first value sets the new email and the second selects user 1. Named keys keep the `$` prefix.

Binding handles values such as `O'Neil` without building SQL strings by hand. For table or column names, map the user's choices to allowed identifiers in your code.

## Query rows {#queries}

[`db.query`](/api#db-query-t-sql-params) returns an array, even when one row matches. Selected column names become object keys. Aliases change those keys. An empty array means no rows matched.

To try an alias, add this snippet **after the insert and before the delete** in the module above.

```js
const contacts = await db.query(
  "SELECT username AS name FROM users WHERE id = ?",
  [1],
);
console.log(contacts); // [{ name: "Alice" }]
```

In a TypeScript module, you can also describe the expected row shape. Place this at the same point in the example. The type helps your editor and does not validate the actual data.

```ts
const rows = await db.query<{ username: string }>(
  "SELECT username FROM users ORDER BY id",
);
console.log(rows[0]?.username); // Alice
```

Next, [commit two changes or undo them together](/transactions).
