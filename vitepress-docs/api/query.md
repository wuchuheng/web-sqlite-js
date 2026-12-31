---
description: Query SQLite rows as JavaScript objects, bind parameters by name or position and handle empty results.
---

# db.query

Read rows as objects keyed by column name or alias.

`query<T = unknown>(sql: string, params?: SQLParams, options?: SqlLogOptions): Promise<T[]>`

| Parameter  | Meaning                                                                            |
| ---------- | ---------------------------------------------------------------------------------- |
| `sql`      | A nonempty query that returns rows.                                                |
| `params?`  | [Bound values](/api#sql-parameters) as a named object or positional array.         |
| `options?` | Optional [log role](/api/on-log#role) for this call. Also available on `tx.query`. |
| `T`        | Optional TypeScript type for one result row. It does not validate runtime data.    |

**Returns** an array of rows, or `[]` if nothing matches.

**Errors** include an empty query, invalid SQL and references to missing columns.

Statements such as `INSERT … RETURNING` can also modify data. Use a [read-only snapshot cursor](/api/open-cursor) if you need to enforce a read-only query.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-example");
try {
  const rows = await db.query(
    "SELECT username FROM (SELECT 1 AS id, 'Alice' AS username) WHERE id = $id",
    { $id: 1 },
  );
  console.log(rows); // [{ username: "Alice" }]
} finally {
  await db.close();
}
```

Change only the bound value of `$id` from `1` to `-1`. The query still succeeds but returns `[]`. Check `rows.length` before reading `rows[0]`.

For the same lookup by position, use `WHERE id = ?` and pass `[1]` for Alice or `[-1]` for no match.

See [typed query results](/essentials#queries).

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
