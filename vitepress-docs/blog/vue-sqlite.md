---
description: Use web-sqlite-js/vue in Vue 3 to save a field note, refresh the list and read the saved row after a browser reload.
---

# How to Use SQLite in Vue 3

Your Vue form has a draft in the input and a list of saved notes below it. When does a draft become a row in SQLite?

Type `High tide at dawn` and choose **Read notes**.

<LiveExample src="/demos/vue.html" name="Vue 3 field notes" />

The draft stays in the input. Choose **Save** once. When the phrase appears in the list, edit the input to say `Low tide`. Choose **Reload** without saving. You should see `High tide at dawn` in the list and a blank input.

## Where the list gets its text

Inside `<script setup>`, [`useQuery`](/frameworks/vue#query) from `web-sqlite-js/vue` reads the saved notes as soon as the file opens.

```ts
const db = useDb();
const list = useQuery<{ body: string }>(select);
```

`db.loading` tells the form when Vue is waiting for the file to open. Keep `list` together so Vue can track `list.rows`, `list.loading` and `list.error` in both the script and the template.

The type describes one row. After a successful read, `list.rows` holds an array such as `[{ body: "High tide at dawn" }]`. Give it directly to `v-for`.

```vue
<li v-for="(text, i) in list.rows" :key="i">{{ text.body }}</li>
```

Editing the input changes only the draft. To save it, prepare the [write](/frameworks/vue#exec) in the same setup script.

```ts
const add = useExec<string>(insert);
```

**Save** passes the form event to `run`. For the phrase you typed, `await add("High tide at dawn")` binds that string to the single `?` in the insert. Once the write succeeds, `list.refresh()` reads the table again. Vue tracks `list.rows` and updates the list.

![Save inserts High tide, then reads the list. Read notes only runs the query.](/diagrams/note-events.svg)

**Read notes** calls `run()` without the event. That makes it the safe button to try if a write may have succeeded but the list didn’t update.

## Prepare the page

Start in a Vue 3 + TypeScript Vite app with `src/main.ts` mounting `App.vue`. Install Web SQLite in the project.

```bash
npm install web-sqlite-js
```

Add [the Vite server headers](/getting-started?setup=vue#setup-http-headers) in `vite.config.ts` alongside the Vue plugin. Open the app on localhost or over HTTPS.

::: details How do I know the headers are working?

Check the HTML response for both headers. In the browser console, `window.crossOriginIsolated` should be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

:::

## Give the note a home {#write-the-database-function}

Create `src/store.ts`. The first time the app opens `article-notes`, SQLite creates the table below. Your app has its own [storage](/storage#local-storage), so it starts with an empty list.

<<< ./examples/notes.ts

## Share the file with the form {#render-the-result}

In `src/main.ts`, install [`createSql`](/frameworks/vue#provider) before mounting the app. The plugin keeps the connection open between submissions and closes it when the app unmounts.

<<< ./examples/vue-main.ts

Copy this component into `src/App.vue`. Inside `<script setup>`, call `useDb`, `useQuery` and `useExec` once. Find the difference between `run($event)` on the form and `run()` on the read button.

::: details src/App.vue

<<< ./examples/Vue.vue

:::

## Which copy comes back? {#save-once-read-twice}

Save a new phrase in the local app. When it appears in the loop, reload the page. The input starts empty. The plugin reopens the file and the query fills the list. In [Web SQLite DevTools](/devtools), look for the phrase in **article-notes → Tables → notes**.

What happens to that loop when the app needs to read two tables? [Add a notebook without changing the template’s list](/blog/vue-relational).
