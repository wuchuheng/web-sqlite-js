---
prev: { text: All articles, link: /blog/ }
next: { text: SolidJS guide, link: /frameworks/solid }
description: Build a SolidJS notes app with web-sqlite-js. Submit a complete note, refresh a query and display saved rows with Solid’s Index component.
---

# Build a SolidJS Notes App with web-sqlite-js

Let’s make a field notebook in Solid. You can type as slowly as you like. SQLite gets one complete note when you submit the form.

Enter `Coast` in **Notebook** and type just `Hig` in **Note**. Choose **Read notes**. Your draft stays in the input. Finish typing `High tide` and choose **Save** once.

<LiveExample id="source" src="/demos/solid-books.html" name="SolidJS field notes">

::: code-group

<<< ./examples/Solid.tsx [App.tsx]

<<< ./examples/books.ts [store.ts]

:::

</LiveExample>

Look for **Coast · High tide** in the list. Both files for the app are in the tabs above. Choose **Show full source** to expand them.

## Start a SolidJS project {#prepare-the-page}

Use an existing Solid + TypeScript Vite app or create one with Node.js and npm.

```bash
npm create vite@9 field-notes -- --template solid-ts --no-immediate
cd field-notes
```

<!--@include: ./examples/vite.txt-->

## Connect the form to SQLite {#write-the-database-function}

1. Copy **store.ts** from the [example files](#source) into `src/store.ts`. It holds the database name, the SQL that creates the tables and the statements that read and write notes.
2. Replace `src/App.tsx` with **App.tsx**. Keep `src/index.tsx` rendering `App`.
3. Run `npm run dev` and open the localhost URL. Check that `window.crossOriginIsolated` returns `true` in the browser console. If it returns `false`, [check the headers](/deployment#verify).

For the same layout, save <a href="/labs/field.css" download="index.css">the demo stylesheet</a> as `src/index.css`.

The local app has separate [browser storage](/storage#local-storage). Save `High tide` under `Coast` in your copy. Use another name throughout if Coast already exists there.

In `App.tsx`, [`SqlProvider`](/frameworks/solid#provider) from `web-sqlite-js/solid` opens `article-books` on mount. It applies the schema in `releases` and shares the connection with `Notes`. Solid closes it when the provider is disposed.

## Write once on submit {#save-the-pair}

Solid runs the setup of `Notes` once per component instance. Here it prepares a query and a [transaction](/frameworks/solid#transaction).

```ts
const list = useQuery<{ body: string }>(select);
const batch = useTransaction();
```

The query runs when the file opens. The transaction waits until `onSubmit` passes the form data to `run`. Save `Sea mist` under Coast and follow the two writes.

```ts
await batch.transaction(async (tx) => {
  await tx.exec(createBook, [name]);
  await tx.exec(insert, [body, name]);
});
```

The first statement creates a notebook only for a new name. The second binds the note text and name to the two `?` placeholders in `insert`. It looks up Coast’s ID and saves the new note with that ID.

## Read the updated rows in JSX {#render-the-result}

Once the transaction commits, `list.refresh()` asks SQLite for the [joined rows](/frameworks/solid#query). Solid tracks the result where the JSX reads it.

```tsx
<Index each={list.rows()}>{(text) => <li>{text().body}</li>}</Index>
```

`list.rows()` reads the latest array. `Index` gives each item an accessor, so `text().body` reads one label such as `Coast · Sea mist`. Neither call sends SQL.

### Why Coast appears twice {#one-notebook-many-notes}

The join returns one row per matching note. Both notes store Coast’s ID as `notebook_id`. The diagram uses 7 as an example.

![High tide and Sea mist share notebook_id 7, the ID of Coast.](/diagrams/notebook-join.svg)

Check **article-books → Tables** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>. Look for one Coast in `notebooks` and two matching entries in `notes`.

## Reopen the app {#save-once-read-twice}

Reload the same URL in the same browser profile. The first query should bring back both **Coast · High tide** and **Coast · Sea mist**.

### Try a blank note {#prove-the-relationship-and-the-rollback}

Enter a new name like `Ghost`, clear **Note** and choose **Save**. The note fails its `CHECK` constraint, so the transaction [rolls back](/transactions#rollback) the notebook insert too.

The handler skipped the refresh. Choose **Read notes** to check the file. Its `LEFT JOIN` would show an empty notebook as **Ghost · (empty)**. Once the read succeeds you should see both Coast notes and no Ghost. If a read fails after a commit, repeat just the read to avoid saving a duplicate.
