---
description: Try web-sqlite-js in the browser playground, load it from a CDN or build a small notes example with a local SQLite database.
---

# Examples

## Save a row in this browser

<a href="/#practice" target="_blank" rel="noopener">Open the Playground</a> and replace the query in the editor with this SQL:

```sql
INSERT INTO users (username, email)
VALUES ('Sam', 'sam@example.com');
```

Change `Sam` to a name you’ll recognize. Choose **Run SQL** once.

Note the ID beside your name. Reload the Playground. It runs a `SELECT` automatically, so look for the same name and ID in the results. Keep that tab open to <a href="/devtools.html#inspect-a-table" target="_blank" rel="noopener">find the same row in DevTools</a>.

## Run a single HTML file

<a href="/examples/cdn.html" target="_blank" rel="noopener">Open the CDN example</a>. The first time you open the page, it saves and displays `Hello from CDN` with ID `1`. On reload, it skips the duplicate insert and displays the same row. View the page source to see the script, or [run a notes form locally with plain HTML](/frameworks/cdn).

## Save a note and mark it complete

Use a [Vite app](/getting-started) with `web-sqlite-js` installed and both isolation headers set. Run this example in `src/main.js` or `src/main.ts`. It opens a separate database called `notes-example`.

The new note starts with `done = 0`. The update marks it complete by setting `done = 1`, and the query returns only completed notes.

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

Open the app and check the browser console. On the first run and after a reload, you should see one completed note.

```json
[{ "body": "Send the invoice" }]
```

On reload, `INSERT OR IGNORE` skips the insert because ID `1` already exists. The update and query still run.

Try changing only the query's bound value to `{ $done: 0 }`. The result is `[]` because the only note is complete.

## More examples

Want to try this with a real checkbox? Open the [task list](/tutorials/todos) or [choose your framework](/frameworks/). Add a task, check it off, reload and find it under **Completed**.

| Try this                                                         | What to check                                     |
| ---------------------------------------------------------------- | ------------------------------------------------- |
| [Create, read, update and delete a contact](/essentials#execute) | Watch an email change, then see the empty result. |
| [Search for `O'Neil`](/essentials#parameter-binding)             | Compare positional and named parameters.          |
| [Read after a reload](/storage#check-persistence)                | Find Alice without inserting her again.           |
| [Import contacts](/transactions#commit)                          | Commit contacts and logs in temporary tables.     |
| [Roll back the import](/transactions#rollback)                   | Confirm only Alice and her log entry remain.      |
| [Add a column](/releases#usage)                                  | Upgrade a table without losing existing rows.     |
| [Preview seed SQL](/devtools/versions#version-tools)             | Try an update on an in-memory copy.               |
| [Trace SQL](/debugging)                                          | Read the time spent executing a statement.        |
