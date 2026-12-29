---
description: Use a SQLite transaction in SolidJS to save a notebook and its note together, then test rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in SolidJS

A notebook’s name must be unique. So how can the same name appear twice in a SolidJS list?

Enter `Coast` in **Notebook** and `High tide` in **Note**. Choose a fresh name if Coast already exists. Save once, change just the note to `Sea mist` and save again.

<LiveExample src="/demos/solid-books.html" name="SolidJS notebooks" />

## Two rows, one notebook {#one-notebook-many-notes}

You should see `Coast · High tide` and `Coast · Sea mist`. In [Web SQLite DevTools](/devtools), open **article-books → Tables → notebooks**. You’ll find only one Coast.

The key is the notebook ID. Follow the number 7 in the diagram. Your browser might assign another ID.

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

Both rows in `notes` store that ID as `notebook_id`. The [query](/frameworks/solid#query) pairs Coast with each matching note. Now follow the result into the same JSX as before.

```tsx
<Index each={list.rows()}>{(text) => <li>{text().body}</li>}</Index>
```

`list.rows()` reads the array Solid tracks. In both items, `text().body` already includes Coast. To ask SQLite for a new result, the handler calls `list.refresh()`.

## How many rows for a notebook with no notes? {#prove-the-relationship-and-the-rollback}

Imagine that SQLite kept a new notebook called `Ghost` but lost its note. A query that required a matching note would miss Ghost entirely. Our `LEFT JOIN` starts with every notebook. A missing note would give you a single result, **Ghost · (empty)**.

Try it. Enter a new name like `Ghost` in **Notebook**, clear **Note** and choose **Save**. Look for a `CHECK` error. The handler stopped before refreshing the query, so the accessor can still return the old list.

Choose **Read notes**. Wait for the error to clear. Both Coast rows should return and Ghost should be missing. Reload to check the saved rows again.

## Keep a pair together on submit {#save-the-pair}

Start with the [SolidJS form](/blog/solid-sqlite). Keep its headers and `SqlProvider`. Replace `src/store.ts` with this module. It opens `article-books` and leaves the earlier `article-notes` file alone.

::: details src/store.ts

<<< ./examples/books.ts

:::

Add the notebook field before the note input in `src/App.tsx`.

```html
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

In the child under the provider, prepare [`useTransaction`](/frameworks/solid#transaction) from `web-sqlite-js/solid`. Take both values from the submitted form before the first `await`.

<!--@include: ./examples/write-pair.txt-->

On the second Coast submission, `createBook` keeps the existing notebook and `insert` attaches another note to it. For Ghost, the blank body fails the second statement. Its error leaves the callback and [undoes the first write](/transactions#rollback).

If a later read fails after a successful save, retry **Read notes**. Another **Save** could add a third note to Coast.
