---
description: Run statements with bound parameters and inspect changes and the last insert ID.
---

# db.exec

Execute a statement or SQL script. Use [`db.query`](/api/query) to retrieve rows.

`exec(sql: string, params?: SQLParams): Promise<ExecResult>`

| Parameter | Meaning                                                |
| --------- | ------------------------------------------------------ |
| `sql`     | SQL text such as `CREATE TABLE` or `UPDATE`.           |
| `params?` | [Bound values](/api#sql-parameters) for the statement. |

**Returns** metadata with optional `changes` and `lastInsertRowid` fields, each a `number` or `bigint`. `changes` reports the most recent insert, update or delete. Read `lastInsertRowid` after a successful insert. Other operations may leave it unchanged.

**Errors** include invalid SQL, failed constraints and invalid bindings.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-example");
try {
  await db.exec(
    "CREATE TEMP TABLE users (id INTEGER PRIMARY KEY, username TEXT)",
  );
  const result = await db.exec("INSERT INTO users(username) VALUES (?)", [
    "Alice",
  ]);
  console.log(result.changes); // 1
} finally {
  await db.close();
}
```

Use [a transaction](/api/transaction) if several writes must all succeed together. One call to `exec` can run multiple statements without grouping them into a transaction.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
