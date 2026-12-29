---
description: Use web-sqlite-js/solid in SolidJS to save a field note, refresh the list and read the saved row after a browser reload.
---

# How to Use SQLite in SolidJS

In Solid, a single keystroke can trigger an update. How do you wait until the whole note is ready before writing it to SQLite?

Type `H`, then `i`, then `g`. Pause and check the list.

<LiveExample src="/demos/solid.html" name="SolidJS field notes" />

Choose **Read notes**. You should see no new row. Now finish typing `High tide` and choose **Save** once. The complete phrase appears.

## A keystroke and a submission

Solid runs the component setup once for this instance. Prepare the [insert](/frameworks/solid#exec) there. The function returned by `useExec<string>` binds one string to the statement’s single `?`.

```ts
const add = useExec<string>(insert);
```

Typing changes the input. Only the submit handler reads the field and passes `entry` to `run`.

```ts
if (entry) await add(String(entry.get("body") ?? ""));
await list.refresh();
```

A reactive effect that reads a changing draft could write on each keystroke. In this form the write stays in the handler. Follow the two buttons to see where the reads meet.

![Save inserts High tide, then reads the list. Read notes skips the insert.](/diagrams/note-events.svg)

If a write succeeds and the read fails, choose **Read notes**. You can repeat the query without adding another row.

## Prepare the page

Use a SolidJS + TypeScript Vite app with `src/index.tsx` rendering `App`. Install Web SQLite in the project.

```bash
npm install web-sqlite-js
```

Add [the Vite server headers](/getting-started?setup=solid#setup-http-headers) in `vite.config.ts` alongside the Solid plugin. Open the app on localhost or over HTTPS.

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

## Let Solid track the result {#render-the-result}

In `src/App.tsx`, place [`SqlProvider`](/frameworks/solid#provider) from `web-sqlite-js/solid` above `Notes`. In the child, declare the [query](/frameworks/solid#query) beside the write.

```ts
const db = useDb();
const list = useQuery<{ body: string }>(select);
```

While the provider opens the file, `db.loading()` keeps the buttons disabled. The query runs when the connection opens. For one saved note it might return `[{ body: "High tide" }]`. Read that array inside JSX so Solid sees the next refresh.

```tsx
<Index each={list.rows()}>{(text) => <li>{text().body}</li>}</Index>
```

The two calls do different jobs. `list.rows()` reads the latest array without sending another SQL statement. `Index` gives the callback an accessor for one item. `text()` reads that item and `.body` picks out the words you saved.

Copy the full component to try it locally.

::: details src/App.tsx

<<< ./examples/Solid.tsx

:::

## Start again without typing {#save-once-read-twice}

Save a new phrase in your app and reload. The provider closes the connection on disposal. When the app mounts again, the initial query reads the saved row before you type a letter. Check **article-notes → Tables → notes** in [Web SQLite DevTools](/devtools).

Next, [find out why one notebook appears twice in the list](/blog/solid-relational).
