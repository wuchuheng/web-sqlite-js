---
description: Save a note in SolidJS, display the bound SQLite query result and read the same row after a browser reload.
---

# How to Use SQLite in SolidJS

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · SolidJS 1.9.12 · Chromium 143_

Solid tracks reads of signals. Putting an insert inside a reactive computation could tie database writes to typing. Give Save its own event handler and let signals describe the result.

## Prepare the page

Use a SolidJS TypeScript Vite app with `src/index.tsx` rendering `App`. Merge the headers into `vite.config.ts` beside the Solid plugin.

```bash
npm install web-sqlite-js@2.6.1
```

[Quick Start for SolidJS + Vite](/getting-started?setup=solid#setup-http-headers) shows where to put these response headers. Check the HTML document over HTTPS or localhost. `window.crossOriginIsolated` must be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

![A form action opens SQLite in the browser, runs a SELECT against the OPFS file and closes before the view updates](/diagrams/note-events.svg)

The page owns the displayed list. Each action opens the local file, runs the SQL and closes its own connection. This trades extra startup work for simple cleanup in a single-form example.

## Write the database function

Create `src/store.ts` beside the component. The import stays inside the function until someone uses the form.

<<< ./examples/notes.ts

## Render the result

Replace `src/App.tsx` with this component.

<<< ./examples/Solid.tsx

Reading `busy()` inside JSX lets Solid update both buttons. Calling `setRows` after the query updates the list. The `Index` callback receives an accessor for each string, so the list item calls `text()`.

With form data, `notes` binds the submitted text to `?` and inserts it. With no argument it skips the insert. In both cases the final query reads the rows in ID order. [Parameter binding](/essentials#parameter-binding) keeps quotes in the text from changing the SQL.

## Save once, read twice

Type `High tide` with a unique suffix, click **Save** once and wait for it to appear. Reload the same URL in the same profile. The list starts empty. Click **Read notes** twice. Your entry should appear exactly once.

![Field notes after a read shows High tide once under the empty input](/articles/notes-result.png)

The screenshot uses the [plain HTML version](/blog/cdn-sqlite) with [optional styling](/labs/field.css). The empty input after reload and the saved row below it come from different places. Only the database knows the saved text.

If Save reports an error, choose **Read notes** before retrying. A commit can succeed even when the next query fails. Check the [reload experiment](/blog/sqlite-after-reload) for an independent test.

**Next** · [How to Use a Local Relational Database in SolidJS](/blog/solid-relational) · [The SolidJS chapter](/frameworks/solid)
