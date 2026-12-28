---
description: Save a note in Next.js, display the bound SQLite query result and read the same row after a browser reload.
---

# How to Use SQLite in Next.js

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · Next.js 16.1.6 · Chromium 143_

The browser has the user's local file. The Next.js server can still send the heading, inputs and empty list. Move the database import into the action that runs after hydration.

## Prepare the page

Use a TypeScript App Router project with an `app/layout.tsx`. Add the headers in `next.config.ts` or `next.config.mjs`, then restart the dev server. Put the files below in `app/notes/`. Use `src/app/notes/` if your project has a `src` root.

```bash
npm install web-sqlite-js@2.6.1
```

[Quick Start for Next.js App Router](/getting-started?setup=next#setup-http-headers) shows where to put these response headers. Check the HTML document over HTTPS or localhost. `window.crossOriginIsolated` must be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

![A form action opens SQLite in the browser, runs a SELECT against the OPFS file and closes before the view updates](/diagrams/note-events.svg)

The page owns the displayed list. Each action opens the local file, runs the SQL and closes its own connection. This trades extra startup work for simple cleanup in a single-form example.

## Write the database function

Create `app/notes/store.ts` beside the component. The import stays inside the function until someone uses the form.

<<< ./examples/notes.ts

## Render the result

Replace `app/notes/page.tsx` with this component.

```tsx
"use client";

<!--@include: ./examples/React.tsx-->
```

Keep `"use client"` at the top of the page. Its initial render uses the same empty rows on the server and browser. The dynamic import runs only when the hydrated form receives an event. A Server Action would run in a different environment from this profile's OPFS.

With form data, `notes` binds the submitted text to `?` and inserts it. With no argument it skips the insert. In both cases the final query reads the rows in ID order. [Parameter binding](/essentials#parameter-binding) keeps quotes in the text from changing the SQL.

## Save once, read twice

Open `/notes` and wait for hydration before typing. Type `High tide` with a unique suffix, click **Save** once and wait for it to appear. Reload the same URL in the same profile. The list starts empty. Click **Read notes** twice. Your entry should appear exactly once.

![Field notes after a read shows High tide once under the empty input](/articles/notes-result.png)

The screenshot uses the [plain HTML version](/blog/cdn-sqlite) with [optional styling](/labs/field.css). The empty input after reload and the saved row below it come from different places. Only the database knows the saved text.

If Save reports an error, choose **Read notes** before retrying. A commit can succeed even when the next query fails. Check the [reload experiment](/blog/sqlite-after-reload) for an independent test.

## Leave the page and return

If your app also has a home route at `/`, place these two links in the existing markup of `app/layout.tsx`. Import `Link` from `next/link` at the top of the file.

```tsx
<nav>
  <Link href="/">Home</Link>
  <Link href="/notes">Notes</Link>
</nav>
```

Click **Home**, return through **Notes**, then choose **Read notes**. Client navigation can replace the component. The saved row should still be there. If the server reports a missing browser API, check that `openDB` is reached only after a form event.

**Next** · [How to Use a Local Relational Database in Next.js](/blog/next-relational) · [The Next.js chapter](/frameworks/next)
