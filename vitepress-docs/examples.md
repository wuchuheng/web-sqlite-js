---
description: Try web-sqlite-js in the browser playground, load it from a CDN or build a small notes example with a local SQLite database.
---

# Examples

## Save a row in this browser

Open the [Playground](/#practice). You’ll see a table of users stored in this browser. Paste this statement into the SQL editor and change `Sam` to a name you’ll recognize.

```sql
INSERT INTO users (username, email) VALUES ('Sam', 'sam@example.com');
```

Choose **Run SQL** once. When the name appears, reload the page. The editor now shows a query, and your new row is still in the table. You can [inspect the row in DevTools](/devtools#inspect-a-table).

## Run a single HTML file

<a href="/examples/cdn.html" target="_blank" rel="noopener">Open the CDN example</a>. The page saves the note `Hello from CDN` and displays the row it just read. View the page source to see the script, or [run it locally with plain HTML](/getting-started?setup=cdn).

## Save a note and mark it complete

Now give the notes a **Done** flag. A new note starts at `0`. Marking it complete sets the flag to `1`, so you can show just the finished notes.

Put this in `src/main.js` or `src/main.ts` in your [Vite app](/getting-started). It opens a separate database called `notes-example`.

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
