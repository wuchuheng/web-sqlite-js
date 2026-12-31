---
description: Edit a contact using db.exec and db.query. Bind a new email safely, look up the changed row and handle an empty result.
---

# CRUD and parameters {#working-with-sqlite}

Alice wants to use her work email. Make a draft of her contact, edit it and check what changed. Then discard the draft. These four operations make up **CRUD** — create, read, update and delete.

## Choose the right method {#open-and-close}

Once you [open a database](/opening), use [`db.exec`](/api/exec) to write a change and [`db.query`](/api/query) to read rows. Both return promises. Await the write before asking for the new value.

![In a new Quick Start database, the app calls db.exec to insert Alice and db.query to read her row. A worker runs both statements using a local OPFS file.](/diagrams/query.svg)

## Edit one contact {#execute}

Use the same site and browser profile as in [the previous chapter](/opening) so the example opens the same `quick-start` address book. We’ll use Alice’s ID (`1`) to copy her row from `users` into a temporary table. The update and delete affect only that draft.

::: details Starting here? Save the sample contact once
[Set up Vite and its two headers](/getting-started#setup-http-headers). Run this in `src/main.js` and look for Alice in the console.

<!--@include: ./.vitepress/FirstQuery.md-->

:::

Replace `src/main.js` with this module. Follow the draft through three reads in the console.

```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  await db.exec(`
    CREATE TEMP TABLE drafts (
      id INTEGER PRIMARY KEY,
      username TEXT,
      email TEXT
    )
  `);
  await db.exec(
    `INSERT INTO temp.drafts
     SELECT id, username, email
     FROM users WHERE id = ?`,
    [1],
  );

  const findAlice = () =>
    db.query(
      `SELECT email FROM temp.drafts
       WHERE username = $name`,
      { $name: "Alice" },
    );
  console.log("Before", await findAlice());

  await db.exec(
    `UPDATE temp.drafts
     SET email = ? WHERE id = ?`,
    ["alice@work.example", 1],
  );
  console.log("After update", await findAlice());

  await db.exec(
    `DELETE FROM temp.drafts
     WHERE id = ?`,
    [1],
  );
  console.log("After delete", await findAlice());
} finally {
  await db.close();
}
```

| Console label | Rows                                |
| ------------- | ----------------------------------- |
| Before        | `[{ email: "alice@example.com" }]`  |
| After update  | `[{ email: "alice@work.example" }]` |
| After delete  | `[]`                                |

**Keep the `WHERE` clause.** The ID limits each change to Alice’s draft. Omitting the condition would update or delete every row in that table.

`DELETE` removes the draft. The temporary table stays available for the last query until `db.close()` removes it.

## Parameter binding {#parameter-binding}

Pass values separately from the SQL as the second argument to `db.exec` or `db.query`. In the update above, the first `?` receives the new email and the second receives Alice’s ID.

You can also bind values by name. Keep the `$` prefix in the matching key. Both forms below keep the apostrophe in the search term `O'Neil` as part of the name.

| SQL condition            | Second argument       |
| ------------------------ | --------------------- |
| `WHERE username = ?`     | `["O'Neil"]`          |
| `WHERE username = $name` | `{ $name: "O'Neil" }` |

Placeholders bind **values**. If a user can choose a sort column, map each choice to an allowed column name in your code.

## Read the result {#queries}

`db.query` returns a promise that resolves to an array of rows. After the delete, `[]` means the query succeeded and found no draft. A failed query rejects the promise.

Add this read after the `"After delete"` log, inside the `try` block. It looks up Alice’s username in the original `users` table. The alias `AS name` makes `name` the key for that column in the result.

```js
const contacts = await db.query(
  `SELECT username AS name
   FROM users WHERE id = ?`,
  [1],
);
console.log(contacts); // [{ name: "Alice" }]
```

Before reading `contacts[0].name`, check that `contacts.length > 0`. You can also use `contacts[0]?.name` to get `undefined` when the array is empty.

::: details Describe one row in TypeScript
For the same query in TypeScript, give `db.query` the shape of one row. Your editor uses it to check your code. SQLite still decides what data the query returns.

```ts
const contacts = await db.query<{ name: string }>(
  `SELECT username AS name
   FROM users WHERE id = ?`,
  [1],
);
console.log(contacts[0]?.name); // Alice
```

:::

Now Bob and Carol want to join the address book. [How can you import both contacts together?](/transactions)
