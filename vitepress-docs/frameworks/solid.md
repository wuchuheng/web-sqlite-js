---
description: Set up Web SQLite in SolidJS. Choose a browser entry point, share query results and decide when to close each connection.
---

# SolidJS

Solid tracks reads of signals. Putting an insert inside a reactive computation could tie database writes to typing. Give Save its own event handler and let signals describe the result.

## Start with one form

[Quick Start for SolidJS + Vite](/getting-started?setup=solid#setup-http-headers) · [How to Use SQLite in SolidJS](/blog/solid-sqlite)

Use a SolidJS TypeScript Vite app with `src/index.tsx` rendering `App`. Merge the headers into `vite.config.ts` beside the Solid plugin.

Open `src/App.tsx`. Reading `busy()` inside JSX lets Solid update both buttons. Calling `setRows` after the query updates the list. The `Index` callback receives an accessor for each string, so the list item calls `text()`.

![A browser event opens a local database, reads a list and closes the connection before updating the view](/diagrams/note-events.svg)

## Share the result

Keep the signals in the parent of the editor and list. Pass the list accessor and save callback down. A count can be a simple derived function that reads `rows().length`.

The first example keeps the lifetime small. Each action opens `article-notes`, optionally inserts a bound value, selects the ordered rows and closes in `finally`. Keep one operation in flight for this database. When a shared connection makes sense, open it once in its owner and pass the actions to consumers.

| Event               | What changes                                                  |
| ------------------- | ------------------------------------------------------------- |
| Edit the draft      | Only the input changes.                                       |
| Save                | Insert one row, then replace the displayed list from a query. |
| Read notes          | Run a fresh query without submitting the form.                |
| Another view writes | The current list keeps its last result until you read again.  |

## Clean up and verify

Use `onCleanup` if you add a long-lived subscription or an app-owned connection. These click handlers leave no subscription behind. A pending write still needs to settle before closing its connection.

Save a distinctive note, reload on the same origin and choose **Read notes**. Verify a single copy. If a refresh fails after a write, retry the read alone. See [persistent storage](/storage) for profile and retention limits.

## Continue

- [How to Use a Local Relational Database in SolidJS](/blog/solid-relational)
- [Build the notes app](/tutorials/notes)
- For the same two operations without a framework, see [plain JavaScript via a CDN](/frameworks/cdn).
