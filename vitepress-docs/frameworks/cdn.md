---
description: Save a note in the browser with one HTML file and a CDN import. Read it after a reload, then save a batch of tasks in one transaction.
prev:
  text: All frameworks
  link: /frameworks/
next:
  text: HTML + CDN · Build a notes app
  link: /blog/cdn-sqlite
---

# Plain JavaScript via a CDN

Save notes in the browser with one HTML file. The page loads Web SQLite from a CDN, so you can run it without installing a package or setting up a build.

## Start with one form {#start-with-one-form}

Enter `High tide` or, if it’s already in the list, a note that isn’t there yet. Choose **Save** once, then **Read notes** twice. You should still see just one copy of your note.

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

## How Save and Read notes share one query {#share-the-result}

In **Button handlers**, **Save** passes the form data to `run`, which inserts the note before reading the list. **Read notes** calls `run()` with no argument, so it skips the insert even when the note is still in the field.

![Save inserts High tide before reading the list. Read notes goes straight to the same query.](/diagrams/note-events.svg)

Both buttons share one connection and stay disabled until the query finishes.

## Clean up and verify {#clean-up-and-verify}

Choose **Reload**. The field clears. You should still find exactly one copy of your note. Inspect **article-notes → Tables → notes** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a> to compare the saved row with the list.

On departure, `pagehide` closes the connection. When the browser restores a cached page, `pageshow` reopens the file and reads the list without submitting the form.

## openDB · Open the local file {#provider}

Save <a href="/labs/cdn-notes.html" download="index.html">the complete index.html</a> and serve it over HTTPS or localhost with [both isolation headers](/deployment#static-html). The file includes its CSS. The browser needs access to jsDelivr.

In the page’s `<script type="module">`, the first `run()` calls `connect()`. Here’s how it loads the library and opens the file.

```js
const { default: openDB } = await import(
  "https://cdn.jsdelivr.net/npm/web-sqlite-js@3.0.1/dist/index.js"
);
const db = await openDB("article-notes");
```

The promise resolves to a connection. Before sharing it, `connect()` uses `db.exec` to create the `notes` table if needed. If setup fails, the form shows the error. Check the [HTML response headers](/deployment#verify) first if the database won’t open.

A different [origin](/storage) or browser profile has a separate file, so notes you save here won’t appear in your local copy. The [notebook app](/blog/cdn-sqlite) uses a separate database called `article-books`.

Follow the snippets below in `notes(entry)`. They show code already in the file unless a step tells you to replace a block.

### db.query · Read a list {#query}

The form runs this query on startup, after a successful save and whenever you choose **Read notes**.

```js
const rows = await db.query("SELECT body FROM notes ORDER BY id");
return rows.map((row) => row.body);
```

`db.query` resolves to an array of objects such as `[{ body: "High tide" }]`. An empty result is `[]`. The form turns each string into an item using `textContent` so angle brackets stay text.

::: details Find notes that match exactly
Replace the query above and keep the same `return` line. The second argument binds one value to `?`. Only notes whose entire text matches `High tide` will appear. Substitute the text of a note saved in your local copy if needed.

```js
const rows = await db.query(
  "SELECT body FROM notes WHERE body = ? ORDER BY id",
  ["High tide"],
);
```

:::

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

Only **Save** passes `entry`, so the write runs once per submission. If you tried either query variation, restore the full list query and its `return` line so you can see every saved note. To inspect the write result in a local copy, replace the existing `if (entry)` block in `notes` with this version.

```js
if (entry) {
  const body = String(entry.get("body") ?? "");
  const result = await db.exec("INSERT INTO notes(body) VALUES (?)", [body]);
  console.log(result.changes);
}
```

Try saving `Sam's notebook`. The second argument binds the whole note to `?`, including the apostrophe. The [write result](/api/exec) reports one changed row, so the replacement block logs `1` in the browser console. A blank note fails the table’s `CHECK` constraint and rejects the promise.

If the read after a save fails, the form shows the error and keeps the previous list visible. Choose **Read notes** to check whether the insert succeeded. Another **Save** could create a duplicate.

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

Here `db` is the open connection in `notes()`. With positional placeholders the same update uses `SET body = ? WHERE id = ?` and `[body, id]`. Capture the result with `const result = await editNote(db, id, body)`. If `result.changes` is zero, no note matched that ID. Run the list query again to refresh the display.
:::

## Build a todo app {#todos}

Choose **Batch add** to paste a checklist from another app. Each nonblank line becomes one task. Put `Pack, find map` on the first line and `Buy tickets` on the second. Choose **Add tasks**.

<LiveExample src="/labs/todos.html" name="HTML todo list">

::: code-group

<<< ../public/labs/todos.html#add{js} [Add one task]

<<< ../public/labs/todos.html [index.html]

<<< ../public/labs/todos.css [todos.css]

:::

</LiveExample>

Look for two new tasks. The comma belongs to the first title. Check off **Buy tickets** and choose **Reload**. You’ll find it under **Completed**. Uncheck it to reopen it.

This list uses a separate database from the notes above. Open <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a> and look for **tutorial-tasks → Tables → tasks**. The [task tutorial](/tutorials/todos) and [Vanilla JavaScript example](/frameworks/vanilla) share this list. Deleting a task here removes it from those examples too.

### db.transaction · Save a batch together {#transaction}

**Add** saves one title. **Batch add** opens the multiline form. When you choose **Add tasks**, the submit handler passes a write callback to `run`. Here’s how that callback saves the whole group in one transaction.

<<< ../public/labs/todos.html#batch{js}

Each insert waits for the one before it. If any insert fails, SQLite rolls back the entire batch and the text stays in the form. Try a [controlled rollback](/tutorials/todos#rollback) in a local copy.

When the transaction callback succeeds, SQLite commits the group. The app clears the form and reads the saved rows. If that read fails, choose **Retry** to reload the list without inserting the tasks again.

To run this checklist yourself, save <a href="/labs/todos.html" download="index.html">index.html</a> and <a href="/labs/todos.css" download="todos.css">todos.css</a> together. Serve them with the [same two headers](/deployment#static-html). To bundle the library with npm, see [JavaScript + Vite](/frameworks/vanilla).

<span id="continue"></span>
