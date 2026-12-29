---
description: Use a SQLite transaction in Next.js to save a notebook and its note together, then test rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in Next.js

Your Next.js page needs to show each note beside its notebook name. Both tables live in the browser. Where should you join them?

In this React Client Component, save `High tide` in a new notebook called `Coast`. Pick another name if Coast exists. Keep the notebook name, change the note to `Sea mist` and save again.

<LiveExample src="/demos/react-books.html" name="Next.js notebooks" />

## Where the join runs {#one-notebook-many-notes}

Choose **Reload** above the form. Look for `Coast · High tide` and `Coast · Sea mist`. The browser reads one notebook and two notes. The two notes share a notebook ID, shown here as 7.

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

The client runs this [query](/frameworks/next#query) under `SqlProvider` once the browser opens the file.

```ts
const list = useQuery<{ body: string }>(select);
```

`select` now combines the two columns and names the result `body`. React reads `list.rows` and renders `text.body` for each match. The first value is already `Coast · High tide` by the time it reaches JSX.

In [Web SQLite DevTools](/devtools), check **article-books → Tables**. Compare the `id` for Coast in `notebooks` with `notebook_id` in both `notes` rows.

## Can a failed save leave a notebook? {#prove-the-relationship-and-the-rollback}

Enter a new notebook name such as `Ghost`, clear **Note** and choose **Save**. Look for a `CHECK` error. The transaction failed before the handler could request fresh rows, so React still shows the previous list.

What would an empty notebook look like? The `LEFT JOIN` starts from all notebooks, keeping even those with no matching notes. The query would display **Ghost · (empty)**.

Choose **Read notes** and wait for the error to clear. Both Coast notes should remain and there should be no Ghost row. If the read itself fails, repeat just the read. Submitting a valid note twice could save two copies.

## Give the Client Component a transaction {#save-the-pair}

The embedded form lets you test SQLite. To try a Next.js route change, start with the [App Router form](/blog/next-sqlite). Keep the headers, the `"use client";` directive and the `SqlProvider` on the page.

Replace `app/notes/store.ts` with this store. It opens `article-books` on your local site, leaving the earlier `article-notes` file intact.

::: details app/notes/store.ts

<<< ./examples/books.ts

:::

In `app/notes/page.tsx`, add the notebook input before the note field.

```html
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

Prepare [`useTransaction`](/frameworks/next#transaction) from `web-sqlite-js/react` beside `useQuery` in the child component. The form sends the two bound values to SQLite in the browser.

<!--@include: ./examples/write-pair.txt-->

The first insert creates or reuses a notebook. The second finds its ID and writes the note. Let an error leave the callback so the [transaction rolls back](/transactions#rollback).

## Leave the route and come back

In your app at `/notes`, save a new notebook and note. Wait for the joined row. Follow the [Home and Notes links](/blog/next-sqlite#leave-the-page-and-return) through `next/link`.

When the page unmounts, its provider closes the connection. On your return, the provider opens the same file and the page reads the join again. Look for the notebook name beside the note without another submission.
