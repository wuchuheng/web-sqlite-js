---
description: Use web-sqlite-js/svelte in Svelte to save a field note, refresh the list and read the saved row after a browser reload.
---

# How to Use SQLite in Svelte

Save a phrase such as `High tide`. Once it appears below the form, change the input to `Sea mist` and choose **Reload** without saving again. Which phrase will Svelte show you?

<LiveExample src="/demos/svelte.html" name="Svelte field notes" />

The first phrase comes back in the list. The second one lived only in the input. When Svelte mounted the form again, the input started empty.

## Where the saved phrase comes from

The script shares a connection and creates a [query store](/frameworks/svelte#query) with `web-sqlite-js/svelte`.

```ts
provideSql(database, { releases });
const list = useQuery<{ body: string }>(select);
```

The first read starts when the file opens. The loop reads the store’s current value through `$list`.

```svelte
{#each $list.rows ?? [] as text}<li>{text.body}</li>{/each}
```

Before the first result, `$list.rows` is `undefined` and the loop uses `[]`. Once SQLite returns a row like `{ body: "High tide" }`, the loop displays its `body`.

Where does a new value come from? After **Save** writes a row, the handler calls `list.refresh()` on the store itself. Trace that read in the diagram.

![Save inserts High tide, then reads the list. Read notes repeats just the query.](/diagrams/note-events.svg)

Choose **Read notes** a few times. The list still contains one copy of your phrase. If a save leaves you unsure whether the write succeeded, repeat the read first.

## Prepare the page

Use a Svelte 5 + TypeScript Vite app with `src/main.ts` mounting `App.svelte`. Install Web SQLite in the project.

```bash
npm install web-sqlite-js
```

Add [the Vite server headers](/getting-started?setup=svelte#setup-http-headers) in `vite.config.ts` alongside the Svelte plugin. Open the app on localhost or over HTTPS.

::: details How do I know the headers are working?

Check the HTML response for both headers. In the browser console, `window.crossOriginIsolated` should be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

:::

## Give the note a home {#write-the-database-function}

Create `src/store.ts`. The first time the app opens `article-notes`, SQLite creates the table below. Your app has its own [storage](/storage#local-storage), so it starts with an empty list.

<<< ./examples/notes.ts

## Give the form a connection {#render-the-result}

In `src/App.svelte`, [`provideSql`](/frameworks/svelte#provider) opens the file on mount and closes the connection on destroy. Add the [write function](/frameworks/svelte#exec) beside the query.

```ts
const db = useDb();
const add = useExec<string>(insert);
let pending = $state(false);
const busy = $derived($db.loading || !!$db.error || $list.loading || pending);
```

The handler calls `await add("High tide")` for the first phrase. Use `$` when reading a store, such as `$db.loading` for the connection or `$list.loading` for the query. Call `add` directly. The form keeps `pending` true until the handler finishes.

Copy the full component to connect those two paths.

::: details src/App.svelte

<<< ./examples/Svelte.svelte

:::

## Which phrase reached the table? {#save-once-read-twice}

In your own app, repeat the two-phrase experiment. Before reloading, inspect **article-notes → Tables → notes** in [Web SQLite DevTools](/devtools). Only the phrase you saved should have a row. Reload to compare the list with that table.

Now [try a failed save and see when the store can show an older result](/blog/svelte-relational).
