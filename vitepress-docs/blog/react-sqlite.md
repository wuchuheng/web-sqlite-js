---
prev: { text: All articles, link: /blog/ }
next: { text: React hooks in practice, link: /tutorials/hooks }
description: Build a React notes app with web-sqlite-js. Save notes by notebook, refresh the list after a transaction and reopen the same SQLite file on reload.
---

# Build a React Notes App with web-sqlite-js

Keep a notebook for each place you visit. React handles the form and list. SQLite saves your observations in the browser, so you can close the tab and come back to them.

Try the finished app. Enter `Coast` in **Notebook** and `High tide` in **Note**. Choose **Save** once. When you see **Coast · High tide**, choose **Reload** above the form.

<LiveExample id="source" src="/demos/react-books.html" name="React field notes">

::: code-group

<<< ./examples/React.tsx [App.tsx]

<<< ./examples/books.ts [store.ts]

:::

</LiveExample>

The inputs start empty, but the list fills back up. Let’s build that behavior in a Vite project. The two tabs above contain the complete files. Choose **Show full source** to expand them.

## Start a React project {#prepare-the-page}

With Node.js and npm installed, create a React + TypeScript app. If you already have one, start in its project directory.

```bash
npm create vite@9 field-notes -- --template react-ts --no-immediate
cd field-notes
```

<!--@include: ./examples/vite.txt-->

## Add the database and form {#write-the-database-function}

1. Copy **store.ts** from the [example files](#source) into `src/store.ts`. It names the database `article-books`. The first time the file opens, the `releases` array supplies the SQL that creates `notebooks` and `notes`.
2. Replace `src/App.tsx` with **App.tsx**. Keep `src/main.tsx` rendering `App`.
3. Run `npm run dev` and open the localhost URL. In the browser console, `window.crossOriginIsolated` should return `true`. If it returns `false`, [check the response headers](/deployment#verify).

For the same layout, save <a href="/labs/field.css" download="index.css">the demo stylesheet</a> as `src/index.css`.

Your localhost URL has separate [browser storage](/storage#local-storage) from this site. Save `High tide` under `Coast` here too. Use a new notebook name throughout if Coast already exists.

## Read the list when React mounts {#render-the-result}

In `App.tsx`, [`SqlProvider`](/frameworks/react#provider) from `web-sqlite-js/react` opens the database when it mounts and closes the connection when it unmounts. Its child `Notes` can use that connection for both reading and writing.

```tsx
<SqlProvider db={database} releases={releases}>
  <Notes />
</SqlProvider>
```

Inside `Notes`, [`useQuery`](/frameworks/react#query) runs `select` as soon as the file opens. While the first read is pending, `list.rows` is `undefined`. The optional chaining in `list.rows?.map(...)` lets React render the form before the rows arrive.

```ts
const list = useQuery<{ body: string }>(select);
const batch = useTransaction();
```

The query joins the two tables and combines the place and observation into a field called `body`. React receives a row like `{ body: "Coast · High tide" }`. What happens when you submit another note for Coast?

## Save a second note {#save-the-pair}

Leave `Coast` in **Notebook**, change **Note** to `Sea mist` and choose **Save**. The form’s `onSubmit` passes both fields to `run` in a `FormData` object. The `if (entry)` check in `run` lets only a submission reach this [transaction](/frameworks/react#transaction).

```ts
await batch.transaction(async (tx) => {
  await tx.exec(createBook, [name]);
  await tx.exec(insert, [body, name]);
});
```

The first statement creates a notebook if the name is new. Coast already exists, so SQLite skips that insert. The second statement binds `Sea mist` and `Coast` to the two `?` placeholders in `insert`. It looks up Coast’s ID and stores it alongside the note.

### One notebook, two list items {#one-notebook-many-notes}

After the transaction commits, `await list.refresh()` runs the query again. Its `LEFT JOIN` matches each note’s `notebook_id` to the same notebook. Here Coast has ID 7. Your ID may differ.

![High tide and Sea mist both refer to the Coast notebook through notebook_id 7.](/diagrams/notebook-join.svg)

React renders **Coast · High tide** and **Coast · Sea mist**. Rendering the list again never calls `onSubmit`. **Read notes** calls `run()` without form data, so you can repeat the query without adding a third row.

## Check what SQLite kept {#save-once-read-twice}

Reload the same URL in the same browser profile. Both notes should return from the initial query. You can inspect their IDs in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a> under **article-books → Tables**.

### Try a blank note {#prove-the-relationship-and-the-rollback}

Enter a new notebook name such as `Ghost`, leave **Note** empty and choose **Save**. SQLite rejects the note with a `CHECK` error. The error leaves the callback, so the transaction helper [rolls back](/transactions#rollback) the new notebook too.

The failed save skipped `list.refresh()`. React is still showing the old list. Choose **Read notes** and wait for the error to clear. The join includes empty notebooks, so a leftover notebook would appear as **Ghost · (empty)**. You should see both Coast notes and no Ghost.

Use the same button if a save succeeds but the following read fails. If the note is already there, another submission would save it twice.

[Follow a React Todo app in Chrome DevTools](/blog/react-sqlite-wasm#inspect-the-live-database-in-chrome) to see the SQL behind each click.
