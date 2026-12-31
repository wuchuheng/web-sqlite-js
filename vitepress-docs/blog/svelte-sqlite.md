---
prev: { text: All articles, link: /blog/ }
next: { text: Svelte guide, link: /frameworks/svelte }
description: Build a Svelte 5 notes app with web-sqlite-js. Read saved notes through a Svelte store and reload the page to see which edits reached SQLite.
---

# Build a Svelte Notes App with web-sqlite-js

In this Svelte app, each observation belongs to a notebook. A Svelte store holds the list you’re looking at. SQLite keeps the notes in your browser between visits.

Save `High tide` in a notebook called `Coast`. When **Coast · High tide** appears below the form, change the input to `Sea mist` and choose **Reload** without saving again.

<LiveExample id="source" src="/demos/svelte-books.html" name="Svelte field notes">

::: code-group

<<< ./examples/Svelte.svelte [App.svelte]

<<< ./examples/books.ts [store.ts]

:::

</LiveExample>

Only the saved observation comes back. Let’s build the form and see how the store gets that row. Choose **Show full source** to expand the files in the tabs above.

## Start a Svelte 5 project {#prepare-the-page}

Use an existing Svelte 5 + TypeScript Vite project or create one with Node.js and npm.

```bash
npm create vite@9 field-notes -- --template svelte-ts --no-immediate
cd field-notes
```

<!--@include: ./examples/vite.txt-->

## Open the file when the form mounts {#write-the-database-function}

Copy **store.ts** from the [example files](#source) into `src/store.ts` and replace `src/App.svelte` with **App.svelte**. Keep `src/main.ts` mounting `App`. For the same layout, save <a href="/labs/field.css" download="app.css">the demo stylesheet</a> as `src/app.css`.

Run `npm run dev` and open the localhost URL. In the browser console, `window.crossOriginIsolated` should be `true`. If it’s `false`, [check the headers](/deployment#verify).

The SQL in `store.ts` creates `notebooks` and `notes` when the app first opens `article-books`. In `App.svelte`, call [`provideSql`](/frameworks/svelte#provider) from `web-sqlite-js/svelte` before creating the query and transaction stores.

```ts
provideSql(database, { releases });
const list = useQuery<{ body: string }>(select);
const batch = useTransaction();
```

The provider opens the connection on mount and closes it when Svelte destroys the component. Your local app uses its own [browser storage](/storage#local-storage). Save `High tide` under `Coast` in the local form, using another name if Coast already exists.

## Show the query result {#render-the-result}

The first [query](/frameworks/svelte#query) starts when the file opens. Svelte subscribes to `list` when the template reads `$list`.

```svelte
{#each $list.rows ?? [] as text}<li>{text.body}</li>{/each}
```

Before the first read finishes, the loop uses `[]`. Each row returned by `select` contains a `body` such as `Coast · High tide`. Svelte displays one label per row.

## Save another note in Coast {#save-the-pair}

Type `Sea mist` and choose **Save**. The form passes both fields to `run`. Call [`batch.transaction`](/frameworks/svelte#transaction) on the store itself, just as you call `list.refresh()` on the query store.

```ts
await batch.transaction(async (tx) => {
  await tx.exec(createBook, [name]);
  await tx.exec(insert, [body, name]);
});
```

Coast already exists, so the first statement skips the notebook insert. The second uses the bound values `[body, name]` to look up Coast’s ID and save the new note.

### One name beside two notes {#one-notebook-many-notes}

After the commit, `list.refresh()` runs the join. The loop gains one row because both notes now match Coast’s ID.

![The two notes, High tide and Sea mist, point to the same Coast notebook through notebook_id 7.](/diagrams/notebook-join.svg)

In <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>, open **article-books → Tables**. Compare Coast’s `id` in `notebooks` with `notebook_id` on both rows in `notes`. Your ID may differ from 7.

## Rebuild the list after a reload {#save-once-read-twice}

Reload the same URL in the same browser profile. Svelte creates a new store. SQLite supplies both **Coast · High tide** and **Coast · Sea mist**.

### Check the store after a failed save {#prove-the-relationship-and-the-rollback}

Use a new notebook name such as `Ghost`, clear **Note** and choose **Save**. A `CHECK` error rejects the note and [rolls back](/transactions#rollback) the new notebook. The handler never reaches `list.refresh()`, so `$list.rows` still holds the earlier result.

Choose **Read notes**. Once the read succeeds, you should see both Coast rows and no Ghost. The `LEFT JOIN` would show a leftover notebook as **Ghost · (empty)**. Use this button to retry a failed read after a commit too. Repeating the save could create a duplicate.
