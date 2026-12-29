---
description: Use web-sqlite-js/angular in Angular to save a field note, refresh the list and read the saved row after a browser reload.
---

# How to Use SQLite in Angular

An Angular template can show a new note as soon as SQLite saves it in your browser. Type a phrase you’ll recognize and choose **Save** once.

<LiveExample src="/demos/angular.html" name="Angular field notes" />

Your phrase appears below the buttons. How did Angular know to update the list?

## Follow one signal

The component gets its connection from the injected `Sql` service. This [query](/frameworks/angular#query) asks for notes when the file opens.

```ts
readonly sql = inject(Sql);
readonly list = this.sql.query<{ body: string }>(select);
```

`sql.loading()` keeps the buttons disabled while the file opens. If opening fails, `sql.error()` gives the template the error to display.

The query type describes one row. For a single note the result might be `[{ body: "High tide" }]`. Here’s how the template reads that array.

```html
@for (text of list.rows() ?? []; track $index) {
<li>{{ text.body }}</li>
}
```

The entire result lives in one signal. Calling `list.rows()` reads it in the template. The `?? []` gives the loop an empty list until rows are available.

**Save** sends the form to `run`. Look at the order of the two calls inside it.

```ts
if (entry) await this.sql.exec(insert, [String(entry.get("body") ?? "")]);
await this.list.refresh();
```

[`this.sql.exec`](/frameworks/angular#exec) binds the submitted text to the insert’s `?`. After the write succeeds, `this.list.refresh()` asks SQLite for fresh rows. The signal changes and Angular updates the loop.

![Save inserts High tide and selects the rows. Read notes goes straight to the select.](/diagrams/note-events.svg)

Choose **Read notes**. It calls `run()` without a form. It can refresh that same signal without duplicating your note, even if a previous refresh failed.

## Prepare the page

Start with a standalone Angular app that bootstraps `App` from `src/app/app.ts` with the selector `app-root`. Install Web SQLite in the project.

```bash
npm install web-sqlite-js
```

Add [the Angular CLI headers](/getting-started?setup=angular#setup-http-headers) to `architect.serve.options` in `angular.json` and run `npx ng serve`. Open the app on localhost or over HTTPS.

::: details How do I know the headers are working?

Check the HTML response for both headers. In the browser console, `window.crossOriginIsolated` should be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

:::

## Give the note a home {#write-the-database-function}

Create `src/app/store.ts`. The first time the app opens `article-notes`, SQLite creates the table below. Your app has its own [storage](/storage#local-storage), so it starts with an empty list.

<<< ./examples/notes.ts

## Connect the component to SQLite {#render-the-result}

Copy the component into `src/app/app.ts`. Import `provideSql` and `Sql` from `web-sqlite-js/angular`. Register [the provider](/frameworks/angular#provider) on the component before injecting the service.

Declare `this.sql.query` in a field initializer. Angular can then register cleanup in the component’s injection context. The service closes its connection with the provider.

::: details src/app/app.ts

<<< ./examples/Angular.ts

:::

While the handler waits, the `saving` signal keeps the buttons disabled through `busy()`. The `finally` block clears it even if a query fails.

## Read after a fresh start {#save-once-read-twice}

Save a new phrase in your Angular app. Reload the same URL once the row appears. The component now has a new signal. The service reopens the same file and the query supplies the old note. Look for it in [Web SQLite DevTools](/devtools) under **article-notes → Tables → notes**.

Next, [save a notebook and its first note together](/blog/angular-relational) and see which operation is safe to retry.
