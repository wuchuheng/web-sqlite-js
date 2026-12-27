---
description: Try web-sqlite-js in the browser playground, load it from a CDN or build a small notes example with a local SQLite database.
---

# Examples

The Playground and Quick Start use `web-sqlite-js@2.4.0-beta.1`. Choose where to run your first example.

| Where                                                                                 | What to try                                                                          |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [Live demo](/#playground)                                                             | Choose **Try it live** and run the insert below. Reload to see Sam again.            |
| <a href="/examples/cdn.html" target="_blank" rel="noopener">Plain HTML with a CDN</a> | See a note saved in this browser. Open the page source to see the JavaScript module. |
| [Your own Vite project](/getting-started)                                             | Set up the response headers, then run JavaScript in the entry module.                |

In the practice editor, use this statement if it is not already filled in. Choose **Run SQL** once, then reload the page. You can also [inspect this row in DevTools](/devtools).

```sql
INSERT INTO users (username, email) VALUES ('Sam', 'sam@example.com');
```

The Playground accepts SQL. The examples below use JavaScript to call SQLite from your app.

## Save a note and mark it complete

Replace your Vite entry module with the code below. It creates a separate `notes-example` database. A new note starts with `done = 0`. An update changes it to `1`, and the query selects completed notes.

```js
import openDB from "web-sqlite-js";

const db = await openDB("notes-example");
try {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY,
      body TEXT,
      done INTEGER DEFAULT 0
    )
  `);
  await db.exec("INSERT OR IGNORE INTO notes (id, body) VALUES (?, ?)", [
    1,
    "Send the invoice",
  ]);
  await db.exec("UPDATE notes SET done = 1 WHERE id = ?", [1]);
  const completed = await db.query(
    "SELECT body FROM notes WHERE done = $done ORDER BY id",
    { $done: 1 },
  );
  console.log(completed);
} finally {
  await db.close();
}
```

The first run prints one completed note. On reload, `INSERT OR IGNORE` skips the existing ID, so the same note appears once.

```json
[{ "body": "Send the invoice" }]
```

Try changing only the query's bound value to `{ $done: 0 }`. The result is `[]` because the only note has already been completed.

## More examples

| Try this                                                         | What to check                                     |
| ---------------------------------------------------------------- | ------------------------------------------------- |
| [Create, read, update and delete a contact](/essentials#execute) | Watch an email change, then see the empty result. |
| [Find Alice by name](/essentials#parameter-binding)              | Compare positional and named parameters.          |
| [Read after a reload](/storage#check-persistence)                | Find Alice without inserting her again.           |
| [Commit two writes](/transactions#commit)                        | Add Bob and his log entry together.               |
| [Roll back two writes](/transactions#rollback)                   | Check that only Alice and her log remain.         |
| [Add a column](/releases#usage)                                  | Upgrade a table without losing existing rows.     |
| [Preview seed SQL](/devtools#version-tools)                      | Test an update while keeping Sam's original row.  |
| [Trace SQL](/debugging)                                          | Read the time spent executing a statement.        |
