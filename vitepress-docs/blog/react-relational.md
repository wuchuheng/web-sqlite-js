---
description: Join notebooks and notes in React. Commit two related writes together and detect a failed rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in React

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · React 19.2.5 · Chromium 143_

One React list can display two tables. Imagine renaming a notebook containing fifty entries. With one shared parent row, a single rename changes what all fifty entries show on the next read.

Start with [How to Use SQLite in React](/blog/react-sqlite). Keep the working form and its hosting headers. This exercise opens a separate `article-books` file so the first example remains intact.

## One notebook, many notes

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

The IDs are illustrative. A notebook has a unique name. Each note has its own ID and a required `notes.notebook_id` that references the notebook. Enabling foreign keys on every connection lets SQLite reject a missing parent.

## Save the pair

Keep `src/App.tsx` from the first article. Add this input inside the form immediately before the note field.

```html
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

Keep both inputs inside the same `onSubmit` form. A single `FormData` then captures the matching name and body. Storing them in separate state variables just to copy them into SQL would add two updates per keystroke.

Replace `src/store.ts` with the following code. Keep the exported function name so the component can call it unchanged.

<<< ./examples/books.ts

The [transaction](/transactions#commit) first creates the notebook or keeps the one with that name. The second statement uses `INSERT … SELECT` to look up its ID. Both statements use `tx`, and the outer query waits for commit. The `finally` block closes this action's connection on success and on error.

React replaces the list with one `setRows` after the transaction and query. If the second statement rejects, the old list remains until you press Read notes. Index keys work here because entries only append and each item is plain text. For editable rows, return `n.id` and key by it.

## Prove the relationship and the rollback

1. Enter `Coast` as the notebook and `High tide` as the note. Save. Keep the notebook name, change the note to `Sea mist` and save again. On an empty run you should see the two rows below.
2. Enter a **new** notebook name such as `Ghost` and clear the note. Save. The second insert fails the nonblank `CHECK` constraint. Leave the error visible until the operation finishes.
3. Click **Read notes**. Then reload the same page and click **Read notes** again. Neither an empty `Ghost` notebook nor a third note should appear.

![The joined result contains Coast twice, once for High tide and once for Sea mist](/articles/books-result.png)

The result shown here comes from the [standalone form](/blog/cdn-relational). A plain inner join would hide a notebook left behind by a partial write. The `LEFT JOIN` makes that failure visible as `Ghost · (empty)`. This is why re-reading after the error matters.

Keep the read separate from Save. If the transaction committed but the joined query failed, retrying Save would append another note.

[The React chapter](/frameworks/react) · [Build the notes app](/tutorials/notes) · [Test a rollback](/transactions#rollback)
