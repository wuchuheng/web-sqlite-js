---
description: Join notebooks and notes in Svelte. Commit two related writes together and detect a failed rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in Svelte

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · Svelte 5.63.0 · Chromium 143_

An optimistic list can briefly show an empty notebook when its first note fails. Wait for SQLite to accept both rows, then assign a single joined result to Svelte state.

Start with [How to Use SQLite in Svelte](/blog/svelte-sqlite). Keep the working form and its hosting headers. This exercise opens a separate `article-books` file so the first example remains intact.

## One notebook, many notes

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

The IDs are illustrative. A notebook has a unique name. Each note has its own ID and a required `notes.notebook_id` that references the notebook. Enabling foreign keys on every connection lets SQLite reject a missing parent.

## Save the pair

Keep `src/App.svelte` from the first article. Add this input inside the form immediately before the note field.

```html
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

Place the new input inside the existing form. Both names flow through the same `FormData`. You can later use `bind:value` for an unsaved preview without making the preview a database trigger.

Replace `src/store.ts` with the following code. Keep the exported function name so the component can call it unchanged.

<<< ./examples/books.ts

The [transaction](/transactions#commit) first creates the notebook or keeps the one with that name. The second statement uses `INSERT … SELECT` to look up its ID. Both statements use `tx`, and the outer query waits for commit. The `finally` block closes this action's connection on success and on error.

The `{#each}` block sees a new array only after the join succeeds. On failure the previous list stays visible beside the error. For movable controls inside a row, select the note ID and use a keyed each block.

## Prove the relationship and the rollback

1. Enter `Coast` as the notebook and `High tide` as the note. Save. Keep the notebook name, change the note to `Sea mist` and save again. On an empty run you should see the two rows below.
2. Enter a **new** notebook name such as `Ghost` and clear the note. Save. The second insert fails the nonblank `CHECK` constraint. Leave the error visible until the operation finishes.
3. Click **Read notes**. Then reload the same page and click **Read notes** again. Neither an empty `Ghost` notebook nor a third note should appear.

![The joined result contains Coast twice, once for High tide and once for Sea mist](/articles/books-result.png)

The result shown here comes from the [standalone form](/blog/cdn-relational). A plain inner join would hide a notebook left behind by a partial write. The `LEFT JOIN` makes that failure visible as `Ghost · (empty)`. This is why re-reading after the error matters.

Keep the read separate from Save. If the transaction committed but the joined query failed, retrying Save would append another note.

[The Svelte chapter](/frameworks/svelte) · [Build the notes app](/tutorials/notes) · [Test a rollback](/transactions#rollback)
