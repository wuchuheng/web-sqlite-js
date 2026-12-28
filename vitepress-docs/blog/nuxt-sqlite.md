---
description: Save a note in Nuxt, display the bound SQLite query result and read the same row after a browser reload.
---

# How to Use SQLite in Nuxt

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · Nuxt 4.4.8 · Chromium 143_

Nuxt can send the first screen before it knows which browser profile is visiting. Render an empty list on both sides, then let a browser event load the OPFS database.

## Prepare the page

Use Nuxt 4 with `<NuxtPage />` in `app/app.vue`. Configure `routeRules` in `nuxt.config.ts` and restart. Put the form and store together under `app/features/notes/`, outside the pages directory.

```bash
npm install web-sqlite-js@2.6.1
```

[Quick Start for Nuxt 4](/getting-started?setup=nuxt#setup-http-headers) shows where to put these response headers. Check the HTML document over HTTPS or localhost. `window.crossOriginIsolated` must be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

![A form action opens SQLite in the browser, runs a SELECT against the OPFS file and closes before the view updates](/diagrams/note-events.svg)

The page owns the displayed list. Each action opens the local file, runs the SQL and closes its own connection. This trades extra startup work for simple cleanup in a single-form example.

## Write the database function

Create `app/features/notes/store.ts` beside the component. The import stays inside the function until someone uses the form.

<<< ./examples/notes.ts

## Render the result

Replace `app/features/notes/FieldNotes.vue` with this component.

<<< ./examples/Vue.vue

Create `app/pages/notes.vue` as the route entry.

```vue
<script setup lang="ts">
import FieldNotes from "~/features/notes/FieldNotes.vue";
</script>

<template><FieldNotes /></template>
```

`<script setup>` can run while rendering on the server. Its initial refs contain deterministic values. Only the hydrated submit or click event reaches `import("web-sqlite-js")` in the store. A server-side data fetch cannot see the user's local file.

With form data, `notes` binds the submitted text to `?` and inserts it. With no argument it skips the insert. In both cases the final query reads the rows in ID order. [Parameter binding](/essentials#parameter-binding) keeps quotes in the text from changing the SQL.

## Save once, read twice

Open `/notes` and wait for hydration before typing. Type `High tide` with a unique suffix, click **Save** once and wait for it to appear. Reload the same URL in the same profile. The list starts empty. Click **Read notes** twice. Your entry should appear exactly once.

![Field notes after a read shows High tide once under the empty input](/articles/notes-result.png)

The screenshot uses the [plain HTML version](/blog/cdn-sqlite) with [optional styling](/labs/field.css). The empty input after reload and the saved row below it come from different places. Only the database knows the saved text.

If Save reports an error, choose **Read notes** before retrying. A commit can succeed even when the next query fails. Check the [reload experiment](/blog/sqlite-after-reload) for an independent test.

## Leave the page and return

If your app also has a home route at `/`, place these two links in the existing markup of `app/app.vue`.

```vue
<nav>
  <NuxtLink to="/">Home</NuxtLink>
  <NuxtLink to="/notes">Notes</NuxtLink>
</nav>
```

Click **Home**, return through **Notes**, then choose **Read notes**. Client navigation can replace the component. The saved row should still be there. If the server reports a missing browser API, check that `openDB` is reached only after a form event.

**Next** · [How to Use a Local Relational Database in Nuxt](/blog/nuxt-relational) · [The Nuxt chapter](/frameworks/nuxt)
