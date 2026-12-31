---
description: Build a Nuxt todo app with createSql from web-sqlite-js/vue. Keep tasks in the browser as you move between routes.
prev:
  text: All frameworks
  link: /frameworks/
next:
  text: Nuxt · Build a notes app
  link: /blog/nuxt-sqlite
---

# Nuxt

Save a task, visit another page and come back. A Nuxt plugin keeps the database open across routes. Each page creates its own queries.

## Try the todo app {#todos}

Enter `Book train`, choose **Add** and check off the task. Choose **Reload**, then select **Completed**. You should see `Book train` still checked.

This example runs the Vue component and shares the [Vue demo’s list](/frameworks/vue). For Nuxt, copy only `Vue.vue` and `todos.ts`. Skip **Demo entry** because Nuxt creates and mounts the Vue app. You’ll install `createSql` in a Nuxt plugin.

<LiveExample src="/demos/vue-todos.html" name="Nuxt todo list">

::: code-group

<<< ./examples/Vue.vue [Vue.vue]

<<< ./examples/todos.ts [todos.ts]

<<< ./examples/vue-main.ts [Demo entry]

:::

</LiveExample>

To inspect the example’s rows, open <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a> and select **todos-vue → Tables → todos**. When your Nuxt app runs on a different origin, it has a separate task list even though it uses the same database name.

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

1. In Nuxt 4, put `<NuxtPage />` in `app/app.vue`.
2. [Set route headers](/deployment#nuxt) in `nuxt.config.ts` and restart Nuxt.
3. Copy `Vue.vue` and `todos.ts` from [the example](#todos) into `app/features/tasks/`.

For the same layout, save <a href="/labs/todos.css" download="todos.css">todos.css</a> in `app/features/tasks/` and add `import "./todos.css";` inside the component’s `<script setup>`.

## Connect with createSql {#provider}

Create `app/plugins/sql.ts` to install the plugin on the Vue app that Nuxt provides.

```ts
import { createSql } from "web-sqlite-js/vue";
import { releases } from "~/features/tasks/todos";

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createSql("todos-vue", { releases }));
});
```

Keep the plugin available during server rendering. The component’s `<script setup>` needs the injected service on both sides. The server can render the loading state. Only the browser opens the file and applies the schema.

Render the component in `app/pages/tasks.vue`.

```vue
<script setup lang="ts">
import Tasks from "~/features/tasks/Vue.vue";
</script>

<template><Tasks /></template>
```

## Leave the page and return {#share-the-result}

::: details Add navigation to a starter app
If you have a home page at `app/pages/index.vue`, put `<NuxtLink to="/">Home</NuxtLink>` and `<NuxtLink to="/tasks">Tasks</NuxtLink>` beside `<NuxtPage />` in `app/app.vue`.
:::

Visit `/tasks` locally, add `Book train` and check it off. Use `NuxtLink` to visit another page and return to `/tasks` without reloading. Your task should still be checked.

When the page unmounts, Vue disposes its queries. The plugin stays active, so a return visit reads fresh rows through the same connection. A full reload opens a new connection to the same file.

**Source walkthrough.** Keep the complete `Vue.vue` in place. The excerpts below follow the composables it imports from `web-sqlite-js/vue`.

<!--@include: ./_vue.txt-->

<!--@include: ./_rollback.txt-->

<span id="continue"></span>
