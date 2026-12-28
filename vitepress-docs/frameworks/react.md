---
description: Set up Web SQLite in React. Choose a browser entry point, share query results and decide when to close each connection.
---

# React

Where should an insert live when React can render a component more than once? In this notebook every write starts with a submit. Rendering a second time only paints the same list.

## Start with one form

[Quick Start for React + Vite](/getting-started?setup=react#setup-http-headers) · [How to Use SQLite in React](/blog/react-sqlite)

Start with a React + TypeScript Vite app that renders `App` from `src/main.tsx`. You can keep `StrictMode`. In `vite.config.ts`, keep the React plugin and add the two server headers.

Open `src/App.tsx`. Capture `event.currentTarget` before the first await. The form data is now a snapshot, so typing during a slow open cannot change the submitted text. The callback around `run()` on Read notes also keeps React's click event out of the write path.

![A browser event opens a local database, reads a list and closes the connection before updating the view](/diagrams/note-events.svg)

## Share the result

Move `run` up to the nearest parent of the form and list if they become siblings. Pass the submit callback to the form and the resulting rows to the list. A separate counter can use `rows.length` without opening another connection.

The first example keeps the lifetime small. Each action opens `article-notes`, optionally inserts a bound value, selects the ordered rows and closes in `finally`. Keep one operation in flight for this database. When a shared connection makes sense, open it once in its owner and pass the actions to consumers.

| Event               | What changes                                                  |
| ------------------- | ------------------------------------------------------------- |
| Edit the draft      | Only the input changes.                                       |
| Save                | Insert one row, then replace the displayed list from a query. |
| Read notes          | Run a fresh query without submitting the form.                |
| Another view writes | The current list keeps its last result until you read again.  |

## Clean up and verify

Triggering an insert in an effect tied to the draft risks saving on every edit. Keep Save attached to the form. If you introduce an initial read in an effect, ignore its result after cleanup so an older response cannot overwrite a later save.

Save a distinctive note, reload on the same origin and choose **Read notes**. Verify a single copy. If a refresh fails after a write, retry the read alone. See [persistent storage](/storage) for profile and retention limits.

## Continue

- [How to Use a Local Relational Database in React](/blog/react-relational)
- [Build the notes app](/tutorials/notes)
- For the same two operations without a framework, see [plain JavaScript via a CDN](/frameworks/cdn).
