---
description: Save a note in Angular, display the bound SQLite query result and read the same row after a browser reload.
---

# How to Use SQLite in Angular

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · Angular 21.2.28 · Chromium 143_

Can a standalone Angular component run SQLite without an extra service? For a single form, a template reference and three signals are enough to make the first save visible.

## Prepare the page

Use a standalone Angular app that bootstraps `App` from `src/app/app.ts` with selector `app-root`. Merge the headers into `architect.serve.options` in `angular.json` and run `npx ng serve`. Leave the app's existing bootstrap configuration in place.

```bash
npm install web-sqlite-js@2.6.1
```

[Quick Start for Angular CLI](/getting-started?setup=angular#setup-http-headers) shows where to put these response headers. Check the HTML document over HTTPS or localhost. `window.crossOriginIsolated` must be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

![A form action opens SQLite in the browser, runs a SELECT against the OPFS file and closes before the view updates](/diagrams/note-events.svg)

The page owns the displayed list. Each action opens the local file, runs the SQL and closes its own connection. This trades extra startup work for simple cleanup in a single-form example.

## Write the database function

Create `src/app/store.ts` beside the component. The import stays inside the function until someone uses the form.

<<< ./examples/notes.ts

## Render the result

Replace `src/app/app.ts` with this component.

<<< ./examples/Angular.ts

The native `#editor` reference points to the form. `run(editor)` captures its fields before awaiting the query. `run()` reads without form data. Signal reads in the template update the buttons and the list when the operation finishes.

With form data, `notes` binds the submitted text to `?` and inserts it. With no argument it skips the insert. In both cases the final query reads the rows in ID order. [Parameter binding](/essentials#parameter-binding) keeps quotes in the text from changing the SQL.

## Save once, read twice

Type `High tide` with a unique suffix, click **Save** once and wait for it to appear. Reload the same URL in the same profile. The list starts empty. Click **Read notes** twice. Your entry should appear exactly once.

![Field notes after a read shows High tide once under the empty input](/articles/notes-result.png)

The screenshot uses the [plain HTML version](/blog/cdn-sqlite) with [optional styling](/labs/field.css). The empty input after reload and the saved row below it come from different places. Only the database knows the saved text.

If Save reports an error, choose **Read notes** before retrying. A commit can succeed even when the next query fails. Check the [reload experiment](/blog/sqlite-after-reload) for an independent test.

**Next** · [How to Use a Local Relational Database in Angular](/blog/angular-relational) · [The Angular chapter](/frameworks/angular)
