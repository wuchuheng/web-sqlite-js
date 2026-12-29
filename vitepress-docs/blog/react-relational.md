---
description: Save related rows in React with web-sqlite-js/react. Use a blank note to test rollback and see why a LEFT JOIN can reveal an empty notebook.
---

# A failed save in React. Did SQLite keep the notebook? {#how-to-use-a-local-relational-database-in-react}

Saving the first note in a new notebook takes two inserts. If the note fails, will React show you what happened to the notebook?

Enter `Coast` in **Notebook** and `High tide` in **Note**. Choose **Save** once. Look for `Coast · High tide`. If Coast or Ghost already appears in the list, use fresh names for this experiment.

<LiveExample src="/demos/react-books.html" name="React notebooks" />

Now change **Notebook** to `Ghost` and clear **Note**. Choose **Save**. You should see an error containing `CHECK` and your Coast note should still be there.

## What the list can tell you {#prove-the-relationship-and-the-rollback}

You’re still looking at the last list React read. The failed save skipped the line that reads it again. An empty notebook could be sitting in SQLite right now.

How would you spot one? Imagine starting with a list of notes and looking up each note’s notebook. Ghost has no notes. You’d never see it.

This form starts at the other end. It lists **every notebook** and looks for matching notes. That’s what the `LEFT JOIN` does. Where the note is missing, the query prints `(empty)`. A leftover notebook would show up as **Ghost · (empty)**.

Now choose **Read notes**. This runs the query again without writing anything. The error should clear. Coast should still be there. Ghost should appear only in the input field, where it’s still a draft. There should be no `Ghost · (empty)` in the list.

## Why the first write went away

The `Notes` component calls [`useTransaction()`](/frameworks/react#transaction) to create `batch`. Here’s how the submit handler uses it. Read the two statements with `name` set to `Ghost` and `body` set to an empty string.

```ts
await batch.transaction(async (tx) => {
  await tx.exec(createBook, [name]);
  await tx.exec(insert, [body, name]);
});
```

`createBook` creates Ghost. Then `insert` asks SQLite to store a blank note. The table checks that the note has some text after trimming spaces. When that check fails, the error leaves the callback. The transaction undoes the first write too. That’s a **rollback**. Your Coast note came from an earlier save, so it stays.

**When a save leaves you unsure, try Read notes first.** A write can succeed even if the next read fails. Wait until you can check the list. Pressing **Save** again could give you two copies.

## Why Coast can appear twice {#one-notebook-many-notes}

This time, put `Coast` back in **Notebook**, type `Sea mist` in **Note** and choose **Save**. You should see both `Coast · High tide` and `Coast · Sea mist`. How many Coast notebooks did you create?

Follow the number 7 in the diagram. Your browser may have picked a different number.

![Two notes, High tide and Sea mist, both point to the one Coast notebook through notebook_id 7.](/diagrams/notebook-join.svg)

There’s only one Coast. The first statement keeps the existing notebook when the name matches. The second finds its ID and attaches the new note. The query repeats the name once for each match.

To check for yourself, open [Web SQLite DevTools](/devtools) and find **article-books → Tables**. Look up Coast’s `id` in `notebooks`. In `notes`, look for that number under `notebook_id` beside both High tide and Sea mist.

## Save related rows with useTransaction {#save-the-pair}

Start with the [single-note React form](/blog/react-sqlite). Keep its `SqlProvider` and server headers. The new store opens `article-books`, so the notes in `article-notes` stay in their own file.

Replace `src/store.ts` with the notebook store below. The last query names the joined text `body`, so the [read hook](/frameworks/react#query) can stay exactly as it was.

```ts
const list = useQuery<{ body: string }>(select);
```

Now one item in `list.rows` looks like `{ body: "Coast · High tide" }`. React can render that with the existing `text.body` expression.

::: details Notebook store · src/store.ts
<<< ./examples/books.ts
:::

In `src/App.tsx`, add this field just before the note input.

```tsx
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

Keep the query and transaction in `Notes` so they share the connection from `SqlProvider`.

<!--@include: ./examples/write-pair.txt-->

Notice where `list.refresh()` sits. A failed write jumps straight to `catch`. **Read notes** calls `run()` with no entry, skips both writes and takes you straight to the refresh.

Try the blank note in your own app with a fresh notebook name. Before you press **Read notes**, say what you’d expect to see if the first write had survived.

For another way to check the same idea, [stop a transaction after both inserts succeed](/transactions#rollback).
