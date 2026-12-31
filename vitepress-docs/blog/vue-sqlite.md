---
prev: { text: All articles, link: /blog/ }
next: { text: Vue 3 guide, link: /frameworks/vue }
description: Build a Vue 3 notes app with web-sqlite-js. Install createSql, save a notebook and a note together, and display the saved rows with v-for after a reload.
---

# Build a Vue 3 Notes App with web-sqlite-js

A Vue form collects a place and an observation. SQLite saves them in your browser. Close the tab, come back and your field notes are still there.

Try it here. Enter `Coast` in **Notebook** and `High tide` in **Note**, then choose **Save**. When **Coast · High tide** appears, change the note to `Sea mist` and choose **Reload** without saving again.

<LiveExample id="source" src="/demos/vue-books.html" name="Vue 3 field notes">

::: code-group

<<< ./examples/Vue.vue [App.vue]

<<< ./examples/books.ts [store.ts]

<<< ./examples/vue-main.ts [main.ts]

:::

</LiveExample>

`High tide` comes back. The draft `Sea mist` disappears. Let’s build the app and follow a saved note from the form to `v-for`. The tabs above contain all three files. Choose **Show full source** to expand them.

## Start a Vue 3 project {#prepare-the-page}

With Node.js and npm installed, create a Vue + TypeScript app. If you already have one, start in its project directory.

```bash
npm create vite@9 field-notes -- --template vue-ts --no-immediate
cd field-notes
```

<!--@include: ./examples/vite.txt-->

## Give the form a database {#write-the-database-function}

Copy **store.ts** from the [example files](#source) to `src/store.ts`. It names the database `article-books`. The first time you open it, the SQL in `releases` creates two tables. Each notebook has a unique name. Each note keeps the ID of the notebook it belongs to.

Replace `src/main.ts` with **main.ts**. Its last line installs [`createSql`](/frameworks/vue#provider) from `web-sqlite-js/vue` before Vue mounts the form.

```ts
createApp(App).use(createSql(database, { releases })).mount("#app");
```

The plugin shares one connection across the app and closes it when the app unmounts. Replace `src/App.vue` with **App.vue**. For the same layout, save <a href="/labs/field.css" download="field.css">field.css</a> in `src/` and add `import "./field.css";` to `src/main.ts`.

Run `npm run dev` and open the localhost URL. Check that `window.crossOriginIsolated` returns `true` in the browser console. If it returns `false`, [check the response headers](/deployment#verify).

## Display the saved notes with v-for {#render-the-result}

Your local app has its own [browser storage](/storage#local-storage), so the note you saved on this site won’t appear there. Save `High tide` under `Coast` in your app. Pick a fresh name if Coast is already in the list.

In `App.vue`, `<script setup>` prepares the [query](/frameworks/vue#query) and [transaction](/frameworks/vue#transaction) on the plugin’s connection.

```ts
const list = useQuery<{ body: string }>(select);
const batch = useTransaction();
```

The first query runs when the file opens. In `store.ts`, `select` combines each notebook name and note into a column named `body`. For your note, the row looks like `{ body: "Coast · High tide" }`. The template reads that field directly.

```vue
<li v-for="(text, i) in list.rows" :key="i">{{ text.body }}</li>
```

Read `list.rows` directly in the template. Destructuring `rows` during setup would capture only its value at that moment.

## Save the draft on submit {#save-the-pair}

Type `Sea mist` under the same notebook. Choose **Read notes** first. The button calls `run()` without an event, so the query runs and your draft stays in the input.

Now choose **Save**. The form’s `@submit.prevent="run($event)"` passes the submit event to `run`. The handler reads the two fields and saves them together.

```ts
await batch.transaction(async (tx) => {
  await tx.exec(createBook, [name]);
  await tx.exec(insert, [body, name]);
});
```

The first save created Coast. This time, `createBook` skips the existing notebook. The second statement binds `Sea mist` and `Coast` to the two `?` placeholders in `insert`, looks up the notebook ID and stores it with the new note.

### How one notebook fills two rows {#one-notebook-many-notes}

After the transaction commits, `await list.refresh()` runs the join again. Both notes point to the same notebook. The diagram uses 7 for its ID.

![Coast has ID 7. High tide and Sea mist both store 7 in notebook_id.](/diagrams/notebook-join.svg)

Vue sees the new `list.rows` and `v-for` displays **Coast · High tide** and **Coast · Sea mist**. In <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a> under **article-books → Tables**, compare Coast’s `id` in `notebooks` with `notebook_id` on both rows in `notes`.

## Reopen the notebook {#save-once-read-twice}

Reload the same URL in the same browser profile. Both rows should return automatically. This time `Sea mist` made it into SQLite.

### Try a blank note {#prove-the-relationship-and-the-rollback}

Enter an unused name such as `Ghost`, clear **Note** and choose **Save**. The first insert creates Ghost. The note fails its `CHECK` constraint. The error escapes the transaction callback, so SQLite [rolls back](/transactions#rollback) the first insert too.

The error skipped `list.refresh()`, so `v-for` still shows the earlier result. Choose **Read notes**. A successful `LEFT JOIN` would include a leftover notebook as **Ghost · (empty)**. Look for both Coast notes and no Ghost.

If a save succeeds but the next query fails, retry **Read notes** first. Submitting the same note again could save a duplicate.
