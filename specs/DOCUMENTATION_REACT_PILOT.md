# The note failed to save. Did SQLite keep the notebook?

Imagine naming a new notebook `Ghost` and pressing **Save** with the first note blank. React shows an error. The list looks exactly as it did a moment ago.

Could you tell from that screen whether Ghost exists?

[Open the React example](https://web-sqlite-js.wuchuheng.com/demos/react-books.html)

Choose **Read notes** first. These examples share a local file called `article-books`. If you see Coast or Ghost in the list, use two fresh names for this experiment.

Enter `Coast` in **Notebook** and `High tide` in **Note**. Choose **Save** once. Look for `Coast · High tide`.

Now change **Notebook** to `Ghost` and clear **Note**. Choose **Save**. You should see an error containing `CHECK` and your Coast note should still be there.

## What the list can tell you

You’re still looking at the last list React read. The failed save skipped the line that reads it again. An empty notebook could be sitting in SQLite right now.

How would you spot one? Imagine starting with a list of notes and looking up each note’s notebook. Ghost has no notes. You’d never see it.

This form starts at the other end. It lists **every notebook** and looks for matching notes. That’s what the `LEFT JOIN` does. Where the note is missing, the query prints `(empty)`. A leftover notebook would show up as **Ghost · (empty)**.

Now choose **Read notes**. This runs the query again without writing anything. The error should clear. Coast should still be there. Ghost should appear only in the input field, where it’s still a draft. There should be no `Ghost · (empty)` in the list.

## Why Ghost disappeared

Here’s the part of the React submit handler that saved Coast. Now read it with `name` set to `Ghost` and `body` set to an empty string.

```ts
await add.transaction(async (tx) => {
  await tx.exec(createBook, [name]);
  await tx.exec(insert, [body, name]);
});
```

`createBook` creates Ghost. Then `insert` asks SQLite to store a blank note. The table checks that the note has some text after trimming spaces. When that check fails, the error leaves the callback. The transaction undoes the first write too. That’s a **rollback**. Your Coast note came from an earlier save, so it stays.

There’s a useful habit here. If a save leaves you unsure what happened, try **Read notes** first. A write can succeed even if the next read fails. If the read fails too, wait until you can check the list. Pressing **Save** again could give you two copies.

## Why Coast can appear twice

This time, put `Coast` back in **Notebook**, type `Sea mist` in **Note** and choose **Save**. You should see both `Coast · High tide` and `Coast · Sea mist`. How many Coast notebooks did you create?

Follow the number 7 in the diagram. Your browser may have picked a different number.

![Two notes, High tide and Sea mist, both point to the one Coast notebook through notebook_id 7.](../vitepress-docs/public/diagrams/notebook-join.svg)

There’s only one Coast. The first statement keeps the existing notebook when the name matches. The second finds its ID and attaches the new note. The query repeats the name once for each match.

To check for yourself, open [Web SQLite DevTools](../vitepress-docs/devtools.md) and find **article-books → Tables**. Look up Coast’s `id` in `notebooks`. In `notes`, look for that number under `notebook_id` beside both High tide and Sea mist.

## Try it in your React app

Start with the [single-note React form](../vitepress-docs/blog/react-sqlite.md). Keep its `SqlProvider` and server headers. The new store opens `article-books`, so the notes in `article-notes` stay in their own file.

Replace `src/store.ts` with [the notebook store](../vitepress-docs/blog/examples/books.ts). The query names its result `body`, so your existing list can render it unchanged.

In `src/App.tsx`, add this field just before the note input.

```tsx
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

Import `createBook` alongside `insert`. Change `useExec` to `useTransaction` in the import from `web-sqlite-js/react`. Inside `Notes`, replace `const add = useExec(insert)` with `const add = useTransaction()`.

Inside `run`, replace the old write and refresh with these lines. Keep the surrounding `try` and `catch`.

```ts
if (entry) {
  const name = String(entry.get("book") ?? "").trim();
  const body = String(entry.get("body") ?? "");
  await add.transaction(async (tx) => {
    await tx.exec(createBook, [name]);
    await tx.exec(insert, [body, name]);
  });
}
await list.refresh();
```

Notice where `list.refresh()` sits. A failed write jumps straight to `catch`. **Read notes** calls `run()` with no entry, skips both writes and takes you straight to that last line.

Try the blank note again in your own app with a fresh notebook name. Before you press **Read notes**, say what you’d expect to see if the first write had survived.
