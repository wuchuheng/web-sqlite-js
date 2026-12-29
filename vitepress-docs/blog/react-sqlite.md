---
description: Use web-sqlite-js/react in React to save a field note, refresh the list and read the saved row after a browser reload.
---

# How to Use SQLite in React

When you save a note in this form, SQLite stores it in your browser and React renders the list again. What stops a second render from saving a second copy?

Type a phrase you’ll recognize. Choose **Read notes** while the text is still in the field.

<LiveExample src="/demos/react.html" name="React field notes" />

The draft stays put. Now choose **Save** once. When the row appears, choose **Read notes** again. Look for a single copy of your phrase.

## Follow the event that can write

Look at the hooks in `Notes`, the child of `SqlProvider`.

```ts
const db = useDb();
const list = useQuery<{ body: string }>(select);
const add = useExec<string>(insert);
```

`db.loading` keeps the buttons disabled while the provider opens the file. [`useQuery`](/frameworks/react#query) reads the saved notes once it opens. The type describes one row. For a single saved phrase, `list.rows` might be `[{ body: "High tide" }]`.

[`useExec<string>`](/frameworks/react#exec) returns a function. React can render `Notes` again without saving anything. The insert runs when you call `await add("High tide")`, binding one string to the single `?` in the SQL.

Both buttons reach the same two lines in `run`.

```ts
if (entry) await add(String(entry.get("body") ?? ""));
await list.refresh();
```

Only the submit handler passes `new FormData(event.currentTarget)`. That’s the `entry` that lets the insert run. **Read notes** calls `run()` with no argument and goes straight to the refresh.

![Save inserts High tide and reads the list. Read notes skips the insert and runs the same query.](/diagrams/note-events.svg)

When React renders the result, it reads `list.rows`. It never calls the submit handler. You can leave Strict Mode on. A second **submission** can still save a duplicate, so if a write might have succeeded, retry **Read notes** first.

## Prepare the page

Use a React + TypeScript Vite app that renders `App` from `src/main.tsx`. Install Web SQLite in the project.

```bash
npm install web-sqlite-js
```

Add [the Vite server headers](/getting-started?setup=react#setup-http-headers) in `vite.config.ts` alongside the React plugin. Open the app on localhost or over HTTPS.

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

## Put the write inside the submit handler {#render-the-result}

Copy the component below into `src/App.tsx`. The [`SqlProvider`](/frameworks/react#provider) from `web-sqlite-js/react` shares its connection through React context and closes it on unmount. Look for the single call to `add` in the submit path.

::: details src/App.tsx

<<< ./examples/React.tsx

:::

## Does the row outlive the component? {#save-once-read-twice}

Save a fresh phrase in your Vite app. Once it appears, reload the same URL in the same browser profile. The new component starts with an empty input, yet its initial query brings your phrase back. In [Web SQLite DevTools](/devtools), look under **article-notes → Tables → notes** for the same text.

So far each submit has written a single row. [What if a notebook is saved and its first note fails?](/blog/react-relational)
