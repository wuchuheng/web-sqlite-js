---
prev: { text: All articles, link: /blog/ }
next: { text: Next.js guide, link: /frameworks/next }
description: Build a Next.js notes app with web-sqlite-js. Render a form on the server, open SQLite in a Client Component and keep notes across reloads and route changes.
---

# Build a Next.js Notes App with web-sqlite-js

Let’s build a `/notes` page with the App Router. Next.js can send the form in the first HTML response. Each visitor’s notebooks live in SQLite in their own browser.

Try the React Client Component here. Enter `Coast` in **Notebook** and `High tide` in **Note**. Choose **Save**, wait for **Coast · High tide** and choose **Reload**.

<LiveExample id="source" src="/demos/react-books.html" name="Next.js field notes">

::: code-group

<<< ./examples/React.tsx [page.tsx]

<<< ./examples/books.ts [store.ts]

:::

</LiveExample>

The note comes back. To see exactly when it joins the page, run the component in Next.js and compare the server response with the rendered list.

## Prepare the App Router project {#prepare-the-page}

Start with a TypeScript project with `app/layout.tsx`. If your project uses `src/app/`, put the files there instead. In the project directory, run the install command.

```bash
npm install web-sqlite-js
```

SQLite needs shared memory in the browser. Add this [`headers()` method](/deployment#nextjs) to the configuration in `next.config.ts` or `next.config.mjs`.

<!--@include: ../.vitepress/quick-start/NextHeaders.md-->

## Add the notes route {#write-the-database-function}

Choose **Show full source** under the [example](#source). Create `app/notes/` and copy both tabs into it.

- **store.ts** names the database `article-books` and defines the SQL for the two tables, the inserts and the query.
- **page.tsx** contains the form. Keep `"use client";` at the top so it can use hooks and handle submissions.

For the same layout, save <a href="/labs/field.css" download="field.css">field.css</a> beside `page.tsx` and add `import "./field.css";` after the `"use client";` directive.

Run `npm run dev` and visit `/notes` on the localhost URL. In the browser console, `window.crossOriginIsolated` should be `true`. If it’s `false`, [check the headers](/deployment#verify).

::: details TypeScript cannot resolve web-sqlite-js/react
Set `compilerOptions.moduleResolution` to `"bundler"` in `tsconfig.json`.
:::

## Open SQLite in the browser {#render-the-result}

Next.js renders the heading, inputs and disabled buttons. When React takes over in the browser, [`SqlProvider`](/frameworks/next#provider) from `web-sqlite-js/react` opens the file and applies the schema in `releases`. The child `Notes` uses that connection.

```ts
const db = useDb();
const list = useQuery<{ body: string }>(select);
const batch = useTransaction();
```

`db.loading` keeps the buttons disabled while the file opens. [`useQuery`](/frameworks/next#query) runs the join once the database is ready. React renders each `text.body` from `list.rows`.

## Save two notes on your site {#save-the-pair}

Your localhost URL has its own [storage](/storage#local-storage). Save `High tide` under `Coast`, using a fresh notebook name if needed. Then save `Sea mist` under the same name.

For each submission, the form passes both fields to `run`. The [transaction](/frameworks/next#transaction) creates the notebook if necessary and inserts the note with that notebook’s ID.

```ts
await batch.transaction(async (tx) => {
  await tx.exec(createBook, [name]);
  await tx.exec(insert, [body, name]);
});
```

### Where the join runs {#one-notebook-many-notes}

After each commit, `list.refresh()` runs `select` in the browser. It matches each note’s `notebook_id` to Coast’s `id`, shown here as 7.

![High tide and Sea mist refer to the same Coast notebook through notebook_id 7.](/diagrams/notebook-join.svg)

You should see **Coast · High tide** and **Coast · Sea mist**. Inspect the rows under **article-books → Tables** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>.

## Compare the response with the page {#save-once-read-twice}

Open the Network panel and reload `/notes`. Select the document and open **Response**. Look for **Field notes**. Your observations should be absent from the HTML. Look at the page itself and you should see both notes again after the first query.

### Leave the page and return

If your app has a home route at `/`, import `Link` from `next/link` and add these links inside the body in `app/layout.tsx`.

```tsx
<nav>
  <Link href="/">Home</Link>
  <Link href="/notes">Notes</Link>
</nav>
```

Choose **Home**, then **Notes**. When the page unmounts, its provider closes the connection. On remount, the provider reopens the same file and the query fills the list again.

### Check a failed save {#prove-the-relationship-and-the-rollback}

Try a new notebook name such as `Ghost` with a blank **Note**. Choose **Save**. The `CHECK` error on the note [rolls back](/transactions#rollback) the notebook insert too. It also skips the refresh.

Choose **Read notes** to run a fresh query. The `LEFT JOIN` would show an empty notebook as **Ghost · (empty)**. After the read succeeds, both Coast rows should remain and Ghost should be absent. If a read fails after a commit, retry just the read to avoid saving a duplicate.
