---
description: Use web-sqlite-js/react in Next.js to save a field note, refresh the list and read the saved row after a browser reload.
---

# How to Use SQLite in Next.js

You saved a note in the browser. When Next.js sends a fresh copy of the page, where does the note come from?

In this React Client Component, type a phrase you’ll recognize and choose **Save**. Once it appears, choose **Reload** above the form.

<LiveExample src="/demos/react.html" name="Next.js field notes" />

The input starts empty and your saved words come back in the list. Those two parts of the page come from different places.

## What the server can send

Next.js can send the heading, the input and the disabled buttons. Only the browser can open your local file. After React attaches to that HTML, a step called hydration, [`SqlProvider`](/frameworks/next#provider) from `web-sqlite-js/react` opens the file. Look at the hooks in its child.

```ts
const db = useDb();
const list = useQuery<{ body: string }>(select);
const add = useExec<string>(insert);
```

`db.loading` keeps the buttons disabled while the file opens. While [`useQuery`](/frameworks/next#query) waits for the initial read, `list.rows` is `undefined`. The JSX uses `list.rows?.map(...)`, so there’s nothing to render yet. When the read completes, each saved row supplies a `body` for the list.

Follow **Read notes** in the diagram. It can repeat the query without submitting the form. If the list failed to refresh after a write, try this button first to avoid a duplicate insert.

![Save inserts High tide and refreshes the list. Read notes runs only the select.](/diagrams/note-events.svg)

The example above runs the client code. To see the server response and test navigation, put the same component on a route in your Next.js app.

## Prepare the page

Use a TypeScript App Router project with `app/layout.tsx`. If your app uses a `src` folder, put the files below under `src/app/`. Install Web SQLite in the project.

```bash
npm install web-sqlite-js
```

Add [the Next.js headers](/getting-started?setup=next#setup-http-headers) in `next.config.ts` or `next.config.mjs` and restart the dev server. Open the app on localhost or over HTTPS.

::: details How do I know the headers are working?

Check the HTML response for both headers. In the browser console, `window.crossOriginIsolated` should be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

:::

## Put the SQL next to the route {#write-the-database-function}

Create `app/notes/store.ts`. This module defines the file name, the initial table and the two statements. Your local site has its own [origin](/storage#local-storage) and starts with its own copy of `article-notes`.

<<< ./examples/notes.ts

## Open the file on the client {#render-the-result}

Save the following page as `app/notes/page.tsx`. Keep `"use client";` at the top. [`useExec<string>`](/frameworks/next#exec) returns the `add` function. Each call binds one string to the insert. Submit in the browser so the handler can reach the local file.

```ts
if (entry) await add(String(entry.get("body") ?? ""));
await list.refresh();
```

The first call waits for the insert to commit. The second reads the saved rows back into React.

::: details app/notes/page.tsx

<<< ./examples/React.tsx

:::

::: details TypeScript cannot resolve web-sqlite-js/react

Set `compilerOptions.moduleResolution` to `"bundler"` in `tsconfig.json`.

:::

## Compare the response with the page {#save-once-read-twice}

Open `/notes` and save a new phrase. Reload the same URL. In the browser’s Network panel, open the response for the HTML document. Look for **Field notes**, then for your phrase. The heading should be in the response. Your phrase should appear in the rendered list once the browser has read it from SQLite.

You can inspect the row directly in [Web SQLite DevTools](/devtools) under **article-notes → Tables → notes**.

## Leave the page and return

If your app also has a home route at `/`, place these two links in the existing markup of `app/layout.tsx`. Import `Link` from `next/link` at the top of the file.

```tsx
<nav>
  <Link href="/">Home</Link>
  <Link href="/notes">Notes</Link>
</nav>
```

Choose **Home**, then **Notes**. When the page unmounts, its provider closes the connection. On your return it reopens the file and the query fills the list. The row should be there without another submit.

[Add a notebook and test the route with data from two tables](/blog/next-relational).
