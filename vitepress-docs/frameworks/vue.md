---
description: Build a Vue 3 todo app with createSql from web-sqlite-js/vue. Check off a task and see how the template tracks the list and remaining count.
prev:
  text: All frameworks
  link: /frameworks/
next:
  text: Vue 3 · Build a notes app
  link: /blog/vue-sqlite
---

# Vue 3

Build a Vue form that saves a task on submit. When the page reopens, SQLite reads the saved rows and `v-for` displays them again.

## Try the todo app {#todos}

Enter `Pack water` and choose **Add**. Select **Active** and check the task. The remaining count drops by one, and **Active** hides the completed task.

Choose **Reload**, then **Completed**. You’ll find `Pack water` still checked. Uncheck it and select **Active** to see it again.

The tabs below the live app contain the three complete source files. If a file is cut off, choose **Show full source**.

<LiveExample src="/demos/vue-todos.html" name="Vue 3 todo list">

::: code-group

<<< ./examples/Vue.vue [App.vue]

<<< ./examples/todos.ts [todos.ts]

<<< ./examples/vue-main.ts [main.ts]

:::

</LiveExample>

Inspect the saved row under **todos-vue → Tables → todos** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>. The [Nuxt example](/frameworks/nuxt) shares this list.

## Run it in your project {#start-with-one-form}

In a Vue 3 + TypeScript project that uses Vite, install the library.

```bash
npm install web-sqlite-js
```

Copy the complete `App.vue`, `todos.ts` and `main.ts` from [the example](#todos) into `src/`.

For the same layout, save <a href="/labs/todos.css" download="todos.css">todos.css</a> next to `src/main.ts` and add `import "./todos.css";` to that file.

Follow the [Vite setup guide](/deployment#vite) to configure cross-origin isolation and start the server with `npx vite`. Open the URL Vite prints, add a task and reload the page to verify that the task is still there.

## Connect with createSql {#provider}

In `src/main.ts`, `createSql` creates the plugin for the `todos-vue` database. Vue installs it with `.use()` before mounting the app.

<<< ./examples/vue-main.ts

The plugin opens the database in the browser and applies the schema from `todos.ts`. Descendants use that connection until the app unmounts.

## Follow a title into the template {#share-the-result}

**Source walkthrough.** Keep the complete `App.vue` in place. The excerpts below follow the composables it imports from `web-sqlite-js/vue`.

<!--@include: ./_vue.txt-->

<!--@include: ./_rollback.txt-->

<span id="continue"></span>
