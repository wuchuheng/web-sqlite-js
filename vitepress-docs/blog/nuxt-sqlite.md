---
description: Use web-sqlite-js/vue in Nuxt to save a field note, refresh the list and read the saved row after a browser reload.
---

# How to Use SQLite in Nuxt

Nuxt can send the form as HTML. The notes you saved live on your device. How do those two parts of the page come together?

Try the Vue component below. Save a phrase such as `High tide at dawn`, wait for it to appear and choose **Reload**.

<LiveExample src="/demos/vue.html" name="Nuxt field notes" />

Your phrase comes back in the list, even though the new input is empty.

## One plugin, two moments

Nuxt renders the form on the server, then Vue takes over in the browser. The component asks for the SQL plugin during both steps. That’s why we register [`createSql`](/frameworks/nuxt#provider) from `web-sqlite-js/vue` in a universal plugin. Only the browser opens the file.

Inside `FieldNotes.vue`, the [read](/frameworks/nuxt#query) and [write](/frameworks/nuxt#exec) both use that plugin.

```ts
const db = useDb();
const list = useQuery<{ body: string }>(select);
const add = useExec<string>(insert);
```

While the plugin opens the file, `db.loading` keeps the buttons disabled. If opening fails, the form displays `db.error.message`.

While the first query runs, `list.rows` is `undefined`. Once SQLite returns the array, Vue renders the `body` of each note.

```html
<li v-for="(text, i) in list.rows" :key="i">{{ text.body }}</li>
```

When you choose **Save**, the handler calls `await add(body)`. The function binds the draft to the SQL placeholder. After the write commits, `list.refresh()` reads the table again. If that read fails, choose **Read notes** to retry it without adding another row.

![Save inserts High tide, then selects the notes. Read notes repeats only the query.](/diagrams/note-events.svg)

The example above runs the Vue component. To see how the plugin outlives a page, try the next part in a Nuxt app.

## Prepare the page

Start with Nuxt 4 and `<NuxtPage />` in `app/app.vue`. Install Web SQLite in the project.

```bash
npm install web-sqlite-js
```

Set [the response headers in routeRules](/getting-started?setup=nuxt#setup-http-headers) in `nuxt.config.ts` and restart Nuxt. Open the app on localhost or over HTTPS.

::: details How do I know the headers are working?

Check the HTML response for both headers. In the browser console, `window.crossOriginIsolated` should be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

:::

## Keep the SQL outside the pages directory {#write-the-database-function}

Create `app/features/notes/store.ts`. The plugin will read the file name and initial schema here. The component will import the statements from the same module.

<<< ./examples/notes.ts

## Give the route access to SQLite {#render-the-result}

Create `app/plugins/sql.ts`. Keep the plain `.ts` extension so the plugin is available during server rendering too.

```ts
import { createSql } from "web-sqlite-js/vue";
import { database, releases } from "~/features/notes/store";

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createSql(database, { releases }));
});
```

Copy this component to `app/features/notes/FieldNotes.vue`. The form passes the submit event to `run`. The read button calls `run()` with no arguments.

::: details app/features/notes/FieldNotes.vue

<<< ./examples/Vue.vue

:::

Create `app/pages/notes.vue` as the route entry.

```vue
<script setup lang="ts">
import FieldNotes from "~/features/notes/FieldNotes.vue";
</script>

<template><FieldNotes /></template>
```

## Save a row on your own site {#save-once-read-twice}

Visit `/notes`. Your local app has its own [origin](/storage#local-storage), so its list can be empty even after using the embedded example. Save a fresh phrase and reload. Look for exactly one copy in **article-notes → Tables → notes** in [Web SQLite DevTools](/devtools).

## Leave the page and return

If your app also has a home route at `/`, place these two links in the existing markup of `app/app.vue`.

```vue
<nav>
  <NuxtLink to="/">Home</NuxtLink>
  <NuxtLink to="/notes">Notes</NuxtLink>
</nav>
```

Choose **Home**, then **Notes**. This time the Nuxt app stays mounted while the route changes. The plugin keeps the connection open. A fresh page query supplies your saved rows without another submission.

[Let the plugin open a second database and follow a joined row through the same trip](/blog/nuxt-relational).
