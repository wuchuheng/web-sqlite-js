---
prev: { text: All articles, link: /blog/ }
next: { text: Angular guide, link: /frameworks/angular }
description: Build an Angular notes app with web-sqlite-js. Provide SQLite to a standalone component, save notes in a transaction and render query results with signals.
---

# Build an Angular Notes App with web-sqlite-js

Build a field notebook with one Angular component. A form saves your observations to SQLite in the browser. A signal supplies the list below it.

Try the app. Enter `Coast` in **Notebook** and `High tide` in **Note**, then choose **Save**. Once **Coast · High tide** appears, choose **Reload**. The form clears and your note comes back.

<LiveExample id="source" src="/demos/angular-books.html" name="Angular field notes">

::: code-group

<<< ./examples/Angular.ts [app.ts]

<<< ./examples/books.ts [store.ts]

:::

</LiveExample>

## Set up the Angular project {#prepare-the-page}

Start with an Angular 21 standalone app where `src/main.ts` bootstraps `App` and `index.html` contains `<app-root>`. In the project directory, install the library.

```bash
npm install web-sqlite-js
```

SQLite needs shared memory. In `angular.json`, merge these headers into your project’s `architect.serve.options` so the development server sends them with the HTML.

```json
{
  "headers": {
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp"
  }
}
```

## Give the component a database {#write-the-database-function}

Choose **Show full source** under the [example](#source). Copy **store.ts** to `src/app/store.ts` and replace `src/app/app.ts` with **app.ts**. For the same layout, save <a href="/labs/field.css" download="field.css">field.css</a> in `src/` and add `@import "./field.css";` at the top of your global stylesheet.

Start the server with `npx ng serve`. Open the localhost URL and check that `window.crossOriginIsolated` is `true` in the browser console. If it’s `false`, [check the Angular settings](/deployment#angular).

The component registers [`provideSql(database, { releases })`](/frameworks/angular#provider) from `web-sqlite-js/angular`. When `App` asks for `Sql`, Angular opens `article-books`. The first release in `store.ts` creates the `notebooks` and `notes` tables. Angular closes the connection when it destroys the provider.

## Read the rows through a signal {#render-the-result}

Keep the [query](/frameworks/angular#query) in a field initializer so Angular can register its cleanup in the component’s injection context.

```ts
readonly sql = inject(Sql);
readonly list = this.sql.query<{ body: string }>(select);
```

The first read starts when the file opens. `list.rows()` reads one signal containing the entire result. Until it arrives, `@for` uses an empty array.

```html
@for (text of list.rows() ?? []; track $index) {
<li>{{ text.body }}</li>
}
```

Your local app has separate [browser storage](/storage#local-storage). Save `High tide` under `Coast` here, choosing a fresh name if needed. When the result arrives, Angular displays `text.body` as **Coast · High tide**.

## Save another note and refresh the list {#save-the-pair}

Enter `Sea mist` under the same name and choose **Save**. The submit handler passes the form to `run`. It reads the two fields and calls [`this.sql.transaction`](/frameworks/angular#transaction).

```ts
await this.sql.transaction(async (tx) => {
  await tx.exec(createBook, [name]);
  await tx.exec(insert, [body, name]);
});
```

The first statement skips the existing notebook. The second binds the note text and notebook name, looks up Coast’s ID and saves the note. When the transaction resolves, the note is saved. Only then does `this.list.refresh()` run the query again.

### One notebook, two rows {#one-notebook-many-notes}

Each note has the same `notebook_id`. The join returns Coast once for each match, and the updated signal gives `@for` two rows.

![High tide and Sea mist both store 7 as notebook_id, matching Coast’s id.](/diagrams/notebook-join.svg)

To check your IDs, open **article-books → Tables** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>. Look for one Coast in `notebooks` and two matching entries in `notes`.

## Check the saved list {#save-once-read-twice}

Reload the same URL in the same browser profile. Angular creates a new signal and the initial query fills it with both Coast notes.

### Which operation should you retry? {#prove-the-relationship-and-the-rollback}

Use an unused name like `Ghost`, clear **Note** and choose **Save**. The note fails its `CHECK` constraint. The transaction [rolls back](/transactions#rollback) the notebook too. The handler skips the refresh, so the signal still holds the previous rows.

Choose **Read notes** to run the query on its own. The `LEFT JOIN` would show **Ghost · (empty)** if the notebook survived. After a successful read, look for both Coast notes and no Ghost.

If the transaction commits but the refresh fails, **Save** stays disabled while `list.error()` holds the error. Retry **Read notes** to see what was saved without adding a duplicate.
