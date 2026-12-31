---
prev: { text: All articles, link: /blog/ }
next: { text: Nuxt guide, link: /frameworks/nuxt }
description: Build a Nuxt 4 notes app with web-sqlite-js. Share a SQLite connection through a Nuxt plugin and read the saved notes whenever you return to the page.
---

# Build a Nuxt Notes App with web-sqlite-js

You’re adding a field notebook to a Nuxt app. Save an observation on `/notes`, visit the home page and come back. A Nuxt plugin keeps the database open while you move between pages.

Try the Vue form first. Enter `Coast` in **Notebook** and `High tide` in **Note**. Choose **Save**. Once **Coast · High tide** appears, choose **Reload** to read it back from SQLite in your browser.

<LiveExample id="source" src="/demos/vue-books.html" name="Nuxt field notes">

::: code-group

<<< ./examples/Vue.vue [FieldNotes.vue]

<<< ./examples/books.ts [store.ts]

:::

</LiveExample>

The example runs the form. To try navigating away and back, put the same files in a Nuxt app.

## Prepare the Nuxt project {#prepare-the-page}

Start with Nuxt 4 and `<NuxtPage />` in `app/app.vue`. Install the library in your project.

```bash
npm install web-sqlite-js
```

SQLite needs shared memory in the browser. Add [these route rules](/deployment#nuxt) to `nuxt.config.ts` so Nuxt sends both isolation headers.

```ts
export default defineNuxtConfig({
  routeRules: {
    "/**": {
      headers: {
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "require-corp",
      },
    },
  },
});
```

## Share one connection across pages {#write-the-database-function}

Choose **Show full source** under the [example](#source). Copy **store.ts** and **FieldNotes.vue** into `app/features/notes/`. The store names the database `article-books` and defines the tables and SQL statements.

Create `app/plugins/sql.ts` to install [`createSql`](/frameworks/nuxt#provider) from `web-sqlite-js/vue` on the Vue app.

```ts
import { createSql } from "web-sqlite-js/vue";
import { database, releases } from "~/features/notes/store";

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createSql(database, { releases }));
});
```

Keep the plain `.ts` extension. The component asks for the plugin both when Nuxt renders the HTML on the server and when Vue takes over in the browser. Only the browser opens the file and applies the schema in `releases`.

## Mount the form at /notes {#render-the-result}

Create `app/pages/notes.vue` to render the form.

```vue
<script setup lang="ts">
import FieldNotes from "~/features/notes/FieldNotes.vue";
</script>

<template><FieldNotes /></template>
```

For the same layout, save <a href="/labs/field.css" download="field.css">field.css</a> beside `FieldNotes.vue` and add `import "./field.css";` inside its `<script setup>`.

Run `npm run dev` and visit `/notes` on the localhost URL. Check that `window.crossOriginIsolated` is `true` in the browser console. If it’s `false`, [check the response headers](/deployment#verify).

Your local app uses its own [browser storage](/storage#local-storage). Save `High tide` under `Coast` there. Pick a fresh notebook name if Coast already exists.

## Save another note under the same name {#save-the-pair}

Change the note to `Sea mist` and choose **Save**. Inside `FieldNotes.vue`, `run` takes the two fields from the submit event. It uses [`useTransaction`](/frameworks/nuxt#transaction) to save the notebook and note together.

```ts
await batch.transaction(async (tx) => {
  await tx.exec(createBook, [name]);
  await tx.exec(insert, [body, name]);
});
```

The first statement skips the existing notebook. The second looks up Coast’s ID by name and stores it with the new note. Once the transaction commits, `list.refresh()` runs the join.

### One notebook, two observations {#one-notebook-many-notes}

Both notes share a `notebook_id`. The query pairs Coast with each matching note, so `v-for` displays **Coast · High tide** and **Coast · Sea mist**.

![High tide and Sea mist both refer to the Coast notebook through notebook_id 7.](/diagrams/notebook-join.svg)

Check your own IDs under **article-books → Tables** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>.

## Leave the page and return

If your app has a home page at `/`, add these links alongside `<NuxtPage />` in the template of `app/app.vue`.

```vue
<nav>
  <NuxtLink to="/">Home</NuxtLink>
  <NuxtLink to="/notes">Notes</NuxtLink>
</nav>
```

Choose **Home**. Vue disposes of the page’s query. The Nuxt app stays mounted, so its plugin keeps the connection. Choose **Notes**. When `FieldNotes.vue` mounts again, it creates a [fresh query](/frameworks/nuxt#query) on that connection.

```ts
const list = useQuery<{ body: string }>(select);
```

### Reload the whole app {#save-once-read-twice}

Reload `/notes` in the same tab. This time Nuxt creates a new app and the plugin reopens the file. Both Coast notes should return without another submission.

### Check a failed save {#prove-the-relationship-and-the-rollback}

Enter a new name such as `Ghost`, leave **Note** blank and choose **Save**. The `CHECK` constraint rejects the note and the transaction [rolls back](/transactions#rollback) the notebook insert. The handler skips `list.refresh()`, so the old list is still on screen.

Choose **Read notes**. The `LEFT JOIN` would show a leftover notebook as **Ghost · (empty)**. Once the read succeeds, look for both Coast notes and no Ghost. If a read fails after a commit, retry just the read to avoid saving a duplicate.
