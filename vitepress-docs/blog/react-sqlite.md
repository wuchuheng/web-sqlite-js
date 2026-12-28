---
description: Save a note in React, display the bound SQLite query result and read the same row after a browser reload.
---

# How to Use SQLite in React

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · React 19.2.5 · Chromium 143_

Where should an insert live when React can render a component more than once? In this notebook every write starts with a submit. Rendering a second time only paints the same list.

## Prepare the page

Start with a React + TypeScript Vite app that renders `App` from `src/main.tsx`. You can keep `StrictMode`. In `vite.config.ts`, keep the React plugin and add the two server headers.

```bash
npm install web-sqlite-js@2.6.1
```

[Quick Start for React + Vite](/getting-started?setup=react#setup-http-headers) shows where to put these response headers. Check the HTML document over HTTPS or localhost. `window.crossOriginIsolated` must be `true`.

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

<<< ./examples/React.tsx

Capture `event.currentTarget` before the first await. The form data is now a snapshot, so typing during a slow open cannot change the submitted text. The callback around `run()` on Read notes also keeps React's click event out of the write path.

With form data, `notes` binds the submitted text to `?` and inserts it. With no argument it skips the insert. In both cases the final query reads the rows in ID order. [Parameter binding](/essentials#parameter-binding) keeps quotes in the text from changing the SQL.

## Save once, read twice

Type `High tide` with a unique suffix, click **Save** once and wait for it to appear. Reload the same URL in the same profile. The list starts empty. Click **Read notes** twice. Your entry should appear exactly once.

![Field notes after a read shows High tide once under the empty input](/articles/notes-result.png)

The screenshot uses the [plain HTML version](/blog/cdn-sqlite) with [optional styling](/labs/field.css). The empty input after reload and the saved row below it come from different places. Only the database knows the saved text.

If Save reports an error, choose **Read notes** before retrying. A commit can succeed even when the next query fails. Check the [reload experiment](/blog/sqlite-after-reload) for an independent test.

**Next** · [How to Use a Local Relational Database in React](/blog/react-relational) · [The React chapter](/frameworks/react)
