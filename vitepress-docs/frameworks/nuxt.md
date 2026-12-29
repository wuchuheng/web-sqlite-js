---
description: Build a Nuxt todo app with createSql from web-sqlite-js/vue. Save tasks, refresh queries and verify a transaction in the browser.
---

# Nuxt

In Nuxt, the app can keep a database connection while a page comes and goes. Register `createSql` from `web-sqlite-js/vue` in a Nuxt plugin. Let each page create the queries it needs.

## Try the todo app {#todos}

Add one fresh title and choose **Reload**. Look for it in the list and beside **Latest**. This example runs the Vue component and shares the Vue demo’s file.

<LiveExample src="/demos/vue-todos.html" name="Nuxt todo list">

::: code-group

<<< ./examples/Vue.vue [Vue.vue]

<<< ./examples/todos.ts [todos.ts]

<<< ./examples/vue-main.ts [Demo entry]

:::

</LiveExample>

To inspect the example’s rows, open [Web SQLite DevTools](/devtools) and select **todos-vue → Tables → todos**. Your Nuxt server’s URL has its own browser storage.

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

Use Nuxt 4 with `<NuxtPage />` in `app/app.vue`. [Set route headers](/getting-started?setup=nuxt#setup-http-headers) in `nuxt.config.ts` and restart Nuxt.

Take **Vue.vue** and **todos.ts** from [the example](#todos). **Demo entry** only mounts the standalone demo.

## Connect with createSql {#provider}

Place `Vue.vue` and `todos.ts` in `app/features/tasks/`. Create `app/plugins/sql.ts` to install the plugin on the Vue app that Nuxt provides.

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

Visit `/tasks` locally and add an unused title such as `Book train`. Follow a `NuxtLink` to another page and come back. Your task should reappear before you do anything else.

::: details Add navigation to a starter app
If you have a home page at `app/pages/index.vue`, put `<NuxtLink to="/">Home</NuxtLink>` and `<NuxtLink to="/tasks">Tasks</NuxtLink>` beside `<NuxtPage />` in `app/app.vue`.
:::

With a normal page unmount, the old component’s queries go away. The plugin still belongs to the app. When the component mounts again it asks for fresh rows on that shared connection. Try a full reload too. Even a new app instance can reopen the same file.

<!--@include: ./_vue.txt-->

## Verify a rollback {#clean-up-and-verify}

Try `Boots, Map` with a fresh first title and one you just saved. The duplicate error leaves the callback and rolls back the batch. Choose **Refresh**. Check that `Camera` is still latest and `Boots` is absent.

## Continue

[Store related notes in Nuxt](/blog/nuxt-relational). If your Vue version falls outside the [supported range](/frameworks/#adapters), use the [core API](/api/open-db) in the browser.
