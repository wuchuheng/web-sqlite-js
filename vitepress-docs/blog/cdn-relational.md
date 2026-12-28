---
description: Join notebooks and notes in Plain JavaScript via a CDN. Commit two related writes together and detect a failed rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in Plain JavaScript via a CDN

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · jsDelivr · Chromium 143_

A notebook and its first note need to survive together. One HTML page can demonstrate a successful commit, a failed insert and the difference a LEFT JOIN makes when looking for incomplete work.

Start with [How to Use SQLite in Plain HTML via a CDN](/blog/cdn-sqlite). Keep the working form and its hosting headers. This exercise opens a separate `article-books` file so the first example remains intact.

## One notebook, many notes

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

The IDs are illustrative. A notebook has a unique name. Each note has its own ID and a required `notes.notebook_id` that references the notebook. Enabling foreign keys on every connection lets SQLite reject a missing parent.

## Save the pair

Use <a href="/labs/cdn-books.html" target="_blank" rel="noopener">the standalone notebooks page</a> or <a href="/labs/cdn-books.html" download="index.html">download its index.html</a> and serve it with the [same two headers](/getting-started?setup=cdn#setup-http-headers). It imports the pinned browser module directly from jsDelivr.

<details>
<summary>View the complete index.html with both tables</summary>

<<< ../public/labs/cdn-books.html

</details>

The second input is named `book`. The DOM submit handler passes both fields through one `FormData` object. Leave the note field optional so the negative test can reach SQLite.

The [transaction](/transactions#commit) first creates the notebook or keeps the one with that name. The second statement uses `INSERT … SELECT` to look up its ID. Both statements use `tx`, and the outer query waits for commit. The `finally` block closes this action's connection on success and on error.

`replaceChildren` updates the ordered list in a single call after the join succeeds. On failure the handler writes the error to `output` and preserves the previous list. Read notes explicitly requests another query.

## Prove the relationship and the rollback

1. Enter `Coast` as the notebook and `High tide` as the note. Save. Keep the notebook name, change the note to `Sea mist` and save again. On an empty run you should see the two rows below.
2. Enter a **new** notebook name such as `Ghost` and clear the note. Save. The second insert fails the nonblank `CHECK` constraint. Leave the error visible until the operation finishes.
3. Click **Read notes**. Then reload the same page and click **Read notes** again. Neither an empty `Ghost` notebook nor a third note should appear.

![The joined result contains Coast twice, once for High tide and once for Sea mist](/articles/books-result.png)

The result shown here comes from the standalone form above. A plain inner join would hide a notebook left behind by a partial write. The `LEFT JOIN` makes that failure visible as `Ghost · (empty)`. This is why re-reading after the error matters.

Keep the read separate from Save. If the transaction committed but the joined query failed, retrying Save would append another note.

[The Plain JavaScript via a CDN chapter](/frameworks/cdn) · [Build the notes app](/tutorials/notes) · [Test a rollback](/transactions#rollback)
