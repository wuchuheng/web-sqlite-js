---
description: Set up Web SQLite in Vue 3. Choose a browser entry point, share query results and decide when to close each connection.
---

# Vue 3

How do you keep a draft editable while SQLite opens? Copy the form at submit time and put only the saved list, busy flag and error in Vue refs.

## Start with one form

[Quick Start for Vue 3 + Vite](/getting-started?setup=vue#setup-http-headers) · [How to Use SQLite in Vue 3](/blog/vue-sqlite)

Use a Vue 3 + TypeScript Vite app where `src/main.ts` mounts `App.vue`. Keep the Vue plugin in `vite.config.ts` and merge in the isolation headers.

Open `src/App.vue`. `@submit.prevent` stops browser navigation before the handler builds `FormData`. Bind the read button to `run()` with the parentheses. With `@click="run"` Vue passes a mouse event whose current target is the button, and the form constructor would receive the wrong element.

![A browser event opens a local database, reads a list and closes the connection before updating the view](/diagrams/note-events.svg)

## Share the result

Keep `rows` and `run` in a common parent. Give the list a read-only rows prop and let the editor emit a submit event. If several descendants need these operations, provide the action and readonly refs once in that subtree.

The first example keeps the lifetime small. Each action opens `article-notes`, optionally inserts a bound value, selects the ordered rows and closes in `finally`. Keep one operation in flight for this database. When a shared connection makes sense, open it once in its owner and pass the actions to consumers.

| Event               | What changes                                                  |
| ------------------- | ------------------------------------------------------------- |
| Edit the draft      | Only the input changes.                                       |
| Save                | Insert one row, then replace the displayed list from a query. |
| Read notes          | Run a fresh query without submitting the form.                |
| Another view writes | The current list keeps its last result until you read again.  |

## Clean up and verify

Do not watch the rows you replace to trigger another query. That creates a read loop. Keep writes in submit handlers, and stop applying results to shared state if the source component has unmounted.

Save a distinctive note, reload on the same origin and choose **Read notes**. Verify a single copy. If a refresh fails after a write, retry the read alone. See [persistent storage](/storage) for profile and retention limits.

## Continue

- [How to Use a Local Relational Database in Vue 3](/blog/vue-relational)
- [Build the notes app](/tutorials/notes)
- For the same two operations without a framework, see [plain JavaScript via a CDN](/frameworks/cdn).
