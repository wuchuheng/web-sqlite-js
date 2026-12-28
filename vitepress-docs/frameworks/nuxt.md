---
description: Set up Web SQLite in Nuxt. Choose a browser entry point, share query results and decide when to close each connection.
---

# Nuxt

Nuxt can send the first screen before it knows which browser profile is visiting. Render an empty list on both sides, then let a browser event load the OPFS database.

## Start with one form

[Quick Start for Nuxt 4](/getting-started?setup=nuxt#setup-http-headers) · [How to Use SQLite in Nuxt](/blog/nuxt-sqlite)

Use Nuxt 4 with `<NuxtPage />` in `app/app.vue`. Configure `routeRules` in `nuxt.config.ts` and restart. Put the form and store together under `app/features/notes/`, outside the pages directory.

Open `app/features/notes/FieldNotes.vue`. `<script setup>` can run while rendering on the server. Its initial refs contain deterministic values. Only the hydrated submit or click event reaches `import("web-sqlite-js")` in the store. A server-side data fetch cannot see the user's local file.

![A browser event opens a local database, reads a list and closes the connection before updating the view](/diagrams/note-events.svg)

## Share the result

Let the feature component own the refs and pass read-only rows to a list child. Keep only serializable display data in any SSR state you share. Open a database from a client event or a client-only owner.

The first example keeps the lifetime small. Each action opens `article-notes`, optionally inserts a bound value, selects the ordered rows and closes in `finally`. Keep one operation in flight for this database. When a shared connection makes sense, open it once in its owner and pass the actions to consumers.

| Event               | What changes                                                  |
| ------------------- | ------------------------------------------------------------- |
| Edit the draft      | Only the input changes.                                       |
| Save                | Insert one row, then replace the displayed list from a query. |
| Read notes          | Run a fresh query without submitting the form.                |
| Another view writes | The current list keeps its last result until you read again.  |

## Clean up and verify

When a page unmounts, a pending operation still owns its connection until its `finally` runs. If you move ownership to a client plugin, descendants should release their listeners on unmount and leave the shared handle to that plugin.

Open `/notes` and wait for hydration before typing. To test a client transition, use `NuxtLink` in your layout to visit another route and return. Select **Read notes** again. The stored list should match even if the page component was recreated.

Save a distinctive note, reload on the same origin and choose **Read notes**. Verify a single copy. If a refresh fails after a write, retry the read alone. See [persistent storage](/storage) for profile and retention limits.

## Continue

- [How to Use a Local Relational Database in Nuxt](/blog/nuxt-relational)
- [Build the notes app](/tutorials/notes)
- For the same two operations without a framework, see [plain JavaScript via a CDN](/frameworks/cdn).
