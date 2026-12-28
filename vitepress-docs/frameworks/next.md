---
description: Set up Web SQLite in Next.js. Choose a browser entry point, share query results and decide when to close each connection.
---

# Next.js

The browser has the user's local file. The Next.js server can still send the heading, inputs and empty list. Move the database import into the action that runs after hydration.

## Start with one form

[Quick Start for Next.js App Router](/getting-started?setup=next#setup-http-headers) · [How to Use SQLite in Next.js](/blog/next-sqlite)

Use a TypeScript App Router project with an `app/layout.tsx`. Add the headers in `next.config.ts` or `next.config.mjs`, then restart the dev server. Put the files below in `app/notes/`. Use `src/app/notes/` if your project has a `src` root.

Open `app/notes/page.tsx`. Keep `"use client"` at the top of the page. Its initial render uses the same empty rows on the server and browser. The dynamic import runs only when the hydrated form receives an event. A Server Action would run in a different environment from this profile's OPFS.

![A browser event opens a local database, reads a list and closes the connection before updating the view](/diagrams/note-events.svg)

## Share the result

Place shared client state above the editor and list in the smallest client subtree that needs it. Pass serializable defaults through the server boundary. Create browser resources from client actions, never as a side effect of evaluating a shared module.

The first example keeps the lifetime small. Each action opens `article-notes`, optionally inserts a bound value, selects the ordered rows and closes in `finally`. Keep one operation in flight for this database. When a shared connection makes sense, open it once in its owner and pass the actions to consumers.

| Event               | What changes                                                  |
| ------------------- | ------------------------------------------------------------- |
| Edit the draft      | Only the input changes.                                       |
| Save                | Insert one row, then replace the displayed list from a query. |
| Read notes          | Run a fresh query without submitting the form.                |
| Another view writes | The current list keeps its last result until you read again.  |

## Clean up and verify

A route transition can unmount a page while its save finishes. This example closes in the store's `finally`. Keep any longer-lived connection in a stable client layout and let only that layout own its cleanup.

Open `/notes` and wait for hydration before typing. To test a client transition, use Link from `next/link` in your layout to visit another route and return. Select **Read notes** again. The stored list should match even if the page component was recreated.

Save a distinctive note, reload on the same origin and choose **Read notes**. Verify a single copy. If a refresh fails after a write, retry the read alone. See [persistent storage](/storage) for profile and retention limits.

## Continue

- [How to Use a Local Relational Database in Next.js](/blog/next-relational)
- [Build the notes app](/tutorials/notes)
- For the same two operations without a framework, see [plain JavaScript via a CDN](/frameworks/cdn).
