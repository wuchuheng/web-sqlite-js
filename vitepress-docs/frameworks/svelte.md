---
description: Set up Web SQLite in Svelte. Choose a browser entry point, share query results and decide when to close each connection.
---

# Svelte

An editable draft and a list of stored notes have different lifetimes. In Svelte 5 the form can own the draft while `$state` holds just the result of a completed query.

## Start with one form

[Quick Start for Svelte 5 + Vite](/getting-started?setup=svelte#setup-http-headers) · [How to Use SQLite in Svelte](/blog/svelte-sqlite)

Use the Svelte 5 + TypeScript Vite template with `src/main.ts` mounting `App.svelte`. Keep the Svelte plugin in `vite.config.ts` and add the isolation headers.

Open `src/App.svelte`. Use Svelte 5's `onsubmit` event property. Call `preventDefault()` before creating `FormData`. The read button wraps `run()` in a function so the click event never becomes an insert argument.

![A browser event opens a local database, reads a list and closes the connection before updating the view](/diagrams/note-events.svg)

## Share the result

Keep `$state` in the component that owns the feature. A list child can receive rows via `$props`. An editor child can call a callback prop. Count rows in `$derived` to avoid issuing a second query.

The first example keeps the lifetime small. Each action opens `article-notes`, optionally inserts a bound value, selects the ordered rows and closes in `finally`. Keep one operation in flight for this database. When a shared connection makes sense, open it once in its owner and pass the actions to consumers.

| Event               | What changes                                                  |
| ------------------- | ------------------------------------------------------------- |
| Edit the draft      | Only the input changes.                                       |
| Save                | Insert one row, then replace the displayed list from a query. |
| Read notes          | Run a fresh query without submitting the form.                |
| Another view writes | The current list keeps its last result until you read again.  |

## Clean up and verify

Treat a component's lifetime separately from an in-flight save. If you add a longer-lived listener, remove it in `onDestroy`. The store already closes each one-shot connection even if the component goes away.

Save a distinctive note, reload on the same origin and choose **Read notes**. Verify a single copy. If a refresh fails after a write, retry the read alone. See [persistent storage](/storage) for profile and retention limits.

## Continue

- [How to Use a Local Relational Database in Svelte](/blog/svelte-relational)
- [Build the notes app](/tutorials/notes)
- For the same two operations without a framework, see [plain JavaScript via a CDN](/frameworks/cdn).
