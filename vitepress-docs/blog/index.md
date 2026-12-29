---
description: Follow a note from a browser form into SQLite. Test a reload, join notes to notebooks and find out what happens when a save fails.
---

# Blog

You reload the page and “High tide” is right where you left it. Did SQLite save your note, or did the app create it again on startup?

[Try the three lines of SQL that can fool you](/blog/sqlite-after-reload). Then use your own words to tell the difference.

## Follow a note through your app {#two-articles-for-each-environment}

Pick your framework or start with plain HTML. Save a note in the first example. Then give it a notebook and see what happens when the second of two writes fails. Both examples run here in your browser.

| Environment                    | Save and reload                                          | Test a failed save                                                |
| ------------------------------ | -------------------------------------------------------- | ----------------------------------------------------------------- |
| [HTML + CDN](/frameworks/cdn)  | [Trace two buttons](/blog/cdn-sqlite)                    | [Let a blank note reach SQLite](/blog/cdn-relational)             |
| [React](/frameworks/react)     | [Render again, save once](/blog/react-sqlite)            | [Can you trust the list after an error?](/blog/react-relational)  |
| [Vue 3](/frameworks/vue)       | [Follow a draft into the list](/blog/vue-sqlite)         | [Keep the same loop for two tables](/blog/vue-relational)         |
| [SolidJS](/frameworks/solid)   | [Type three letters, write one row](/blog/solid-sqlite)  | [Why does one notebook appear twice?](/blog/solid-relational)     |
| [Svelte](/frameworks/svelte)   | [Compare a draft with a saved note](/blog/svelte-sqlite) | [Find out what the store remembers](/blog/svelte-relational)      |
| [Angular](/frameworks/angular) | [Watch a signal update the list](/blog/angular-sqlite)   | [Decide which call to retry](/blog/angular-relational)            |
| [Next.js](/frameworks/next)    | [Open a browser file after hydration](/blog/next-sqlite) | [Return to the joined rows through a link](/blog/next-relational) |
| [Nuxt](/frameworks/nuxt)       | [Share a plugin across routes](/blog/nuxt-sqlite)        | [Reopen the page on a shared connection](/blog/nuxt-relational)   |

Try saving a note in React and opening the Vue example in the same browser profile. Your words should appear there too. On this site the note forms share one local database, and the notebook forms share a second one. Use sample text.

Ready to add checkboxes, filters and downloads? [Build the complete notes app](/tutorials/notes).
