---
description: Set up Web SQLite in Plain JavaScript via a CDN. Choose a browser entry point, share query results and decide when to close each connection.
---

# Plain JavaScript via a CDN

One HTML file gives you two buttons. Both can make a saved note appear in the list. Only one should write it.

## Start with one form {#start-with-one-form}

Enter `High tide` and choose **Save** once. If that phrase is already in the list, add a fresh word to it. Choose **Read notes** twice. Count how many copies of your new note you can see.

<LiveExample src="/labs/cdn-notes.html" name="HTML + CDN field notes">

::: code-group

```js [Button handlers]
form.onsubmit = (event) => {
  event.preventDefault();
  run(new FormData(form));
};
form.querySelector('[type="button"]').onclick = () => run();
```

<<< ../public/labs/cdn-notes.html [index.html]

:::

</LiveExample>

## Share the result {#share-the-result}

Look at **Button handlers**. A submit passes the form data to `run`. **Read notes** calls `run()` with no argument. Follow each path to the same query.

![Save inserts High tide before reading the list. Read notes goes straight to the same query.](/diagrams/note-events.svg)

Both paths reuse one connection. While a call is running the buttons are disabled. A failed read leaves the old list on screen. Choose **Read notes** before trying **Save** again, since the insert might have committed.

## Clean up and verify {#clean-up-and-verify}

Choose **Reload**. The field clears. You should still find exactly one copy of your note. Inspect **article-notes → Tables → notes** in [Web SQLite DevTools](/devtools) to compare the saved row with the list.

On departure, `pagehide` closes the connection. When the browser restores a cached page, `pageshow` reopens the file and reads the list without submitting the form.

## openDB · Open the local file {#provider}

Save <a href="/labs/cdn-notes.html" download="index.html">the complete index.html</a> and serve it over HTTPS or localhost with [both isolation headers](/getting-started?setup=cdn#setup-http-headers). The file includes its CSS. The browser needs access to jsDelivr.

In the page’s `<script type="module">`, the first `run()` calls `connect()`. Here’s how it loads the library and opens the file.

```js
const { default: openDB } = await import(
  "https://cdn.jsdelivr.net/npm/web-sqlite-js@3.0.0/dist/index.js"
);
const db = await openDB("article-notes");
```

The promise resolves to a connection. Before sharing it, `connect()` uses `db.exec` to create the `notes` table if needed. If setup fails, the form shows the error. Check the [HTML response headers](/deployment#verify) first if the database won’t open.

The [plain HTML article](/blog/cdn-sqlite) shares this database on this site. Your own [origin](/storage) or browser profile has a separate file. Try the snippets below inside `notes(entry)` in your local copy, where `db` is already open.

### db.query · Read a list {#query}

The form runs this query on startup, after a successful save and whenever you choose **Read notes**.

```js
const rows = await db.query("SELECT body FROM notes ORDER BY id");
return rows.map((row) => row.body);
```

`db.query` resolves to an array of objects such as `[{ body: "High tide" }]`. An empty result is `[]`. The form turns each string into an item using `textContent` so angle brackets stay text.

To find just the notes that match a phrase, replace the query above and keep the same `return` line. The second argument binds one value to `?`.

```js
const rows = await db.query(
  "SELECT body FROM notes WHERE body = ? ORDER BY id",
  ["High tide"],
);
```

The browser waits for the promise each time. A failed query rejects it. The form shows the error and keeps the last list visible until a read succeeds.

### db.query with LIMIT 1 · Read one row {#first}

To show only the most recent note, replace the list query and its `return` line together.

```js
const [latest] = await db.query(
  "SELECT body FROM notes ORDER BY id DESC LIMIT 1",
);
return latest ? [latest.body] : [];
```

`ORDER BY` puts the newest ID first. Even with `LIMIT 1`, the query returns an array. Destructuring gives you one object or `undefined` when no row matched. The `return` line keeps the list renderer working in both cases.

### db.exec · Save a note {#exec}

Try saving `Sam's notebook`. The apostrophe is part of the value in the second argument. Only **Save** passes `entry`, so this block runs once per submission, before the list query.

```js
if (entry) {
  const body = String(entry.get("body") ?? "");
  const result = await db.exec("INSERT INTO notes(body) VALUES (?)", [body]);
  console.log(result.changes);
}
```

The [write result](/api/exec) reports one changed row for this insert. A blank note fails the table’s `CHECK` constraint and rejects the promise. If you’re unsure whether a save succeeded, **Read notes** skips the insert and runs just the query. A second **Save** can create a duplicate.

::: details Edit a note by ID
To add an edit button, keep the ID from `SELECT id, body FROM notes` alongside each note. Pass the open connection, that ID and the new text to the handler.

```js
async function editNote(db, id, body) {
  return db.exec("UPDATE notes SET body = $body WHERE id = $id", {
    $id: id,
    $body: body,
  });
}
```

Here `db` is the open connection in `notes()`. With positional placeholders the same update uses `SET body = ? WHERE id = ?` and `[body, id]`. Check `result.changes` for a missing note, then run the list query again.
:::

## Build a todo app {#todos}

What if one click needs to save two tasks? This second form opens a separate file, `tutorial-tasks`. The [task tutorial](/tutorials/todos) shares it. Use sample titles. **Finish** permanently deletes the selected row.

Try `Pack, Find map` with **Add batch**, then try `Boots, Pack`. Use fresh titles if necessary, repeating only the first one at the end. When the duplicate fails, choose **Read tasks**. Can you find `Boots`?

<LiveExample src="/labs/todos.html" name="HTML todo list">

::: code-group

<<< ../public/labs/todos.html [index.html]

<<< ../public/labs/field.css [field.css]

:::

</LiveExample>

### db.transaction · Save a batch together {#transaction}

Inside the task form’s submit handler, `input` is the **Tasks** field. The form splits its value at commas and passes a write function to `run`. That function receives the open `tutorial-tasks` connection.

<<< ../public/labs/todos.html#part-1{js}

Each `tx.exec` binds one title. The transaction resolves after commit with the callback’s return value, here `undefined`. Only then does the app clear the field and query the saved tasks.

In the second batch, `Boots` went in first. The duplicate `Pack` made the next insert fail. Let that error leave the callback so the transaction rolls back and `run` can display the error. Choose **Read tasks** to query the table again. `Pack` and `Find map` should still be there, with no `Boots`.

Inspect **tutorial-tasks → Tables → tasks** to check the rows directly. Copy both **index.html** and **field.css** into the same folder to run this app locally.

## Continue

[Save a notebook and its first note in one transaction](/blog/cdn-relational), or choose [JavaScript + Vite](/getting-started?setup=vanilla) to bundle the app.
