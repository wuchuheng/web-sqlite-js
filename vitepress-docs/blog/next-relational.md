---
description: Join notebooks and notes in Next.js. Commit two related writes together and detect a failed rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in Next.js

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · Next.js 16.1.6 · Chromium 143_

Should a Server Component fetch your notebook names? The data in this example lives in local OPFS. The join belongs in the same browser operation as the write so it sees exactly what that tab committed.

Start with [How to Use SQLite in Next.js](/blog/next-sqlite). Keep the working form and its hosting headers. This exercise opens a separate `article-books` file so the first example remains intact.

## One notebook, many notes

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

The IDs are illustrative. A notebook has a unique name. Each note has its own ID and a required `notes.notebook_id` that references the notebook. Enabling foreign keys on every connection lets SQLite reject a missing parent.

## Save the pair

Keep `app/notes/page.tsx` from the first article. Add this input inside the form immediately before the note field.

```html
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

Keep the input inside the client form and preserve `"use client"`. Submitting a server form would move the work away from the file. The existing submit handler captures both values for the local transaction.

Replace `app/notes/store.ts` with the following code. Keep the exported function name so the component can call it unchanged.

<<< ./examples/books.ts

The [transaction](/transactions#commit) first creates the notebook or keeps the one with that name. The second statement uses `INSERT … SELECT` to look up its ID. Both statements use `tx`, and the outer query waits for commit. The `finally` block closes this action's connection on success and on error.

The client component calls `setRows` with the joined strings after the query. Navigating away can discard that state. After returning, **Read notes** rebuilds it from the browser's file. A server cache refresh alone cannot query OPFS.

## Prove the relationship and the rollback

1. Enter `Coast` as the notebook and `High tide` as the note. Save. Keep the notebook name, change the note to `Sea mist` and save again. On an empty run you should see the two rows below.
2. Enter a **new** notebook name such as `Ghost` and clear the note. Save. The second insert fails the nonblank `CHECK` constraint. Leave the error visible until the operation finishes.
3. Click **Read notes**. Then reload the same page and click **Read notes** again. Neither an empty `Ghost` notebook nor a third note should appear.

![The joined result contains Coast twice, once for High tide and once for Sea mist](/articles/books-result.png)

The result shown here comes from the [standalone form](/blog/cdn-relational). A plain inner join would hide a notebook left behind by a partial write. The `LEFT JOIN` makes that failure visible as `Ghost · (empty)`. This is why re-reading after the error matters.

Open `/notes` and wait for hydration before typing. To test a client transition, use Link from `next/link` in your layout to visit another route and return. Select **Read notes** again. The stored list should match even if the page component was recreated.

Keep the read separate from Save. If the transaction committed but the joined query failed, retrying Save would append another note.

[The Next.js chapter](/frameworks/next) · [Build the notes app](/tutorials/notes) · [Test a rollback](/transactions#rollback)
