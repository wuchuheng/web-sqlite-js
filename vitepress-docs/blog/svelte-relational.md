---
description: Use a SQLite transaction in Svelte to save a notebook and its note together, then test rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in Svelte

Your Svelte form tries to save a notebook and its first note. An error appears above the list. Is the list still showing what’s in SQLite?

Save `High tide` in a notebook called `Coast`. If you see Coast already, use a fresh name. Wait for the row to appear.

<LiveExample src="/demos/svelte-books.html" name="Svelte notebooks" />

## What the store still remembers {#prove-the-relationship-and-the-rollback}

Change **Notebook** to an unused name such as `Ghost`, clear **Note** and choose **Save** again. You should see a `CHECK` error above `Coast · High tide`. Look at what the list reads.

```svelte
{#each $list.rows ?? [] as text}<li>{text.body}</li>{/each}
```

SQLite rejected the blank note before the handler reached `list.refresh()`. The [query store](/frameworks/svelte#query) still holds the last successful result. The loop could look exactly like this even if the first write had left an empty notebook.

A fresh read would expose it. The `LEFT JOIN` keeps notebooks with no matching notes, so you’d see **Ghost · (empty)**. Choose **Read notes**. Once the error clears, the loop receives fresh rows. Coast should still be there and Ghost should be absent.

If you ever see a read error after a successful commit, use this same button. A second submission could save the note twice.

## Watch the loop gain one row {#one-notebook-many-notes}

Put `Coast` back in the notebook field. Save `Sea mist` and look for a second Coast row. Each note carries its notebook’s ID. The diagram uses 7 for both.

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

In [Web SQLite DevTools](/devtools), find **article-books → Tables**. Compare the actual `id` for Coast in `notebooks` with `notebook_id` beside both rows in `notes`.

## Make both inserts succeed together {#save-the-pair}

Keep the [Svelte form](/blog/svelte-sqlite), its headers and its `provideSql` call. Replace `src/store.ts` with the module below. The provider now opens `article-books`. Your original notes stay in `article-notes`.

::: details src/store.ts

<<< ./examples/books.ts

:::

Add the notebook input before the note field in `src/App.svelte`.

```html
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

Call [`useTransaction`](/frameworks/svelte#transaction) from `web-sqlite-js/svelte` below `provideSql`. Call `batch.transaction` on that store in the handler. The `$` prefix belongs on the values you read in the template, such as `$list.rows`.

<!--@include: ./examples/write-pair.txt-->

The first statement creates Ghost. The second fails because a note needs some text. The error leaves the callback, which [rolls back the pair](/transactions#rollback). Catch it in the existing outer handler.

Try a successful pair in your own app. Reload and watch the new query store fill the loop from the saved rows.
