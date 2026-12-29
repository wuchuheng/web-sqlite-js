---
description: Build a Vue 3 todo app with createSql from web-sqlite-js/vue. Save tasks, refresh queries and verify a transaction in the browser.
---

# Vue 3

Build a task list that remembers what you added when you reload the page. A Vue form saves each task in SQLite, and `v-for` displays the rows.

## Try the todo app {#todos}

Type a new title such as `Pack water`. Choose **Refresh** while it’s still a draft. The text should stay in the field. Now choose **Add** and watch where it goes.

<LiveExample src="/demos/vue-todos.html" name="Vue 3 todo list">

::: code-group

<<< ./examples/Vue.vue [App.vue]

<<< ./examples/todos.ts [todos.ts]

<<< ./examples/vue-main.ts [main.ts]

:::

</LiveExample>

The field clears and the title appears both in the list and beside **Latest**. In [Web SQLite DevTools](/devtools) you can find the single new row under **todos-vue → Tables → todos**.

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

[Configure Vite](/getting-started?setup=vue#setup-http-headers) and place `App.vue`, `todos.ts` and `main.ts` in `src/`.

## Connect with createSql {#provider}

Register the plugin before mounting to the Vite starter’s `#app` element. This is the complete `src/main.ts`.

<<< ./examples/vue-main.ts

The plugin opens the database in the browser and applies the schema from `todos.ts`. Descendants use that connection until the app unmounts. Call the composables in `<script setup>`.

## Follow a title into the template {#share-the-result}

<!--@include: ./_vue.txt-->

## Verify a rollback {#clean-up-and-verify}

Submit `Boots, Map` with a new first title and a repeated second one. The duplicate error leaves the callback and rolls back the batch. Choose **Refresh**. You should still see `Camera` as the latest task and no `Boots` in the list.

Choose **Reload**. The plugin reopens the file and the list repopulates without another submit.

## Continue

[Display two related tables in one Vue loop](/blog/vue-relational). If your Vue version falls outside the [supported range](/frameworks/#adapters), use the [core API](/api/open-db).
