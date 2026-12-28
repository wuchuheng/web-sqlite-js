---
description: Find a Web SQLite entry file and hosting configuration for React, Vue 3, SolidJS, Svelte, Angular, Next.js, Nuxt or plain HTML.
---

# Frameworks

Choose the environment that renders your form. Each chapter uses the Web SQLite 2.6.1 core API and the framework's own state and event handlers.

| Chapter                                       | Form component                      | Quick Start                                                       |
| --------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------- |
| [Plain JavaScript via a CDN](/frameworks/cdn) | `index.html`                        | [Header setup](/getting-started?setup=cdn#setup-http-headers)     |
| [React](/frameworks/react)                    | `src/App.tsx`                       | [Header setup](/getting-started?setup=react#setup-http-headers)   |
| [Vue 3](/frameworks/vue)                      | `src/App.vue`                       | [Header setup](/getting-started?setup=vue#setup-http-headers)     |
| [SolidJS](/frameworks/solid)                  | `src/App.tsx`                       | [Header setup](/getting-started?setup=solid#setup-http-headers)   |
| [Svelte](/frameworks/svelte)                  | `src/App.svelte`                    | [Header setup](/getting-started?setup=svelte#setup-http-headers)  |
| [Angular](/frameworks/angular)                | `src/app/app.ts`                    | [Header setup](/getting-started?setup=angular#setup-http-headers) |
| [Next.js](/frameworks/next)                   | `app/notes/page.tsx`                | [Header setup](/getting-started?setup=next#setup-http-headers)    |
| [Nuxt](/frameworks/nuxt)                      | `app/features/notes/FieldNotes.vue` | [Header setup](/getting-started?setup=nuxt#setup-http-headers)    |

For vanilla JavaScript with a bundler, follow [JavaScript + Vite](/getting-started?setup=vanilla).

## What does the browser own?

![The form triggers a local read and the current view updates after its connection closes](/diagrams/note-events.svg)

The profile and origin determine which [local file](/storage) the app can reopen. Server-rendered pages can send an empty list and labels. Wait for a browser event to access OPFS. After a save, query again to update the visible rows.

[Read both article series](/blog/) or [build the notes app](/tutorials/notes).
