---
description: Set up Web SQLite in Angular. Choose a browser entry point, share query results and decide when to close each connection.
---

# Angular

Can a standalone Angular component run SQLite without an extra service? For a single form, a template reference and three signals are enough to make the first save visible.

## Start with one form

[Quick Start for Angular CLI](/getting-started?setup=angular#setup-http-headers) · [How to Use SQLite in Angular](/blog/angular-sqlite)

Use a standalone Angular app that bootstraps `App` from `src/app/app.ts` with selector `app-root`. Merge the headers into `architect.serve.options` in `angular.json` and run `npx ng serve`. Leave the app's existing bootstrap configuration in place.

Open `src/app/app.ts`. The native `#editor` reference points to the form. `run(editor)` captures its fields before awaiting the query. `run()` reads without form data. Signal reads in the template update the buttons and the list when the operation finishes.

![A browser event opens a local database, reads a list and closes the connection before updating the view](/diagrams/note-events.svg)

## Share the result

Move `notes` behind an injectable service if two routes share it. Inject the same service into the editor and list. Expose a read-only signal for the last successful rows and have the service coordinate writes.

The first example keeps the lifetime small. Each action opens `article-notes`, optionally inserts a bound value, selects the ordered rows and closes in `finally`. Keep one operation in flight for this database. When a shared connection makes sense, open it once in its owner and pass the actions to consumers.

| Event               | What changes                                                  |
| ------------------- | ------------------------------------------------------------- |
| Edit the draft      | Only the input changes.                                       |
| Save                | Insert one row, then replace the displayed list from a query. |
| Read notes          | Run a fresh query without submitting the form.                |
| Another view writes | The current list keeps its last result until you read again.  |

## Clean up and verify

Scope a shared service to its intended owner. If it keeps a connection open, register cleanup with `DestroyRef` at that scope and drain pending operations before closing. A component that only reads the signal should not close the service's database.

Save a distinctive note, reload on the same origin and choose **Read notes**. Verify a single copy. If a refresh fails after a write, retry the read alone. See [persistent storage](/storage) for profile and retention limits.

## Continue

- [How to Use a Local Relational Database in Angular](/blog/angular-relational)
- [Build the notes app](/tutorials/notes)
- For the same two operations without a framework, see [plain JavaScript via a CDN](/frameworks/cdn).
