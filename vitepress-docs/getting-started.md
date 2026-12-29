---
pageClass: quick-start
outline: 2
description: Save a row in a local SQLite database, reload your page and read it back. Follow the steps for JavaScript, plain HTML or your framework.
---

<script setup>
import { onMounted, ref } from "vue";

const setups = {
  vanilla: "JavaScript + Vite",
  react: "React + Vite",
  vue: "Vue + Vite",
  next: "Next.js (App Router)",
  nuxt: "Nuxt 4",
  angular: "Angular CLI",
  svelte: "Svelte 5 + Vite",
  solid: "SolidJS + Vite",
  cdn: "Plain HTML + CDN",
};
const setup = ref("vanilla");

onMounted(() => {
  const url = new URL(location.href);
  const choice = url.searchParams.get("setup");
  if (Object.hasOwn(setups, choice)) setup.value = choice;
  else if (url.hash === "#option-b-cdn-script-tag-no-build-step") setup.value = "cdn";
});

function chooseSetup(event) {
  setup.value = event.target.value;
  const url = new URL(location.href);
  url.searchParams.set("setup", setup.value);
  history.replaceState(history.state, "", url);
}
</script>

# Quick Start {#getting-started}

Web SQLite lets JavaScript and TypeScript apps run SQL in the browser. The browser keeps the database file for your site, so you can close the tab and come back to your data without running a database server.

[Try it in the Playground](/#practice) or choose your setup below. You’ll save a row in your app, reload the page and read it back.

<label class="setup-picker">
  <span>Your setup</span>
  <select :value="setup" @change="chooseSetup">
    <option v-for="(name, key) in setups" :key="key" :value="key">{{ name }}</option>
  </select>
</label>

## 1. Install {#quick-start}

<span id="option-a-npm-bundler"></span><span id="option-b-cdn-script-tag-no-build-step"></span>

<!-- Keep every snippet in the HTML. VitePress omits static code blocks from the hydration bundle. -->
<div v-show="setup === 'cdn'">

Create an empty folder with an `index.html` file. In step 3, the page will import Web SQLite directly from jsDelivr.

<a href="/examples/cdn.html" target="_blank" rel="noopener">Open a working HTML example</a>

</div>
<div v-show="setup !== 'cdn'">

Run this in your project folder. The package includes SQLite and the worker that runs your queries.

::: code-group

```bash [npm]
npm install web-sqlite-js
```

```bash [pnpm]
pnpm add web-sqlite-js
```

```bash [yarn]
yarn add web-sqlite-js
```

```bash [bun]
bun add web-sqlite-js
```

```bash [deno]
deno add npm:web-sqlite-js
```

:::

</div>

## 2. Configure HTTP headers {#setup-http-headers}

Serve your page over HTTPS or localhost. Your server needs to send two headers with the page so SQLite can use shared memory.

<div v-show="setup === 'next'">

Add `headers()` to the existing export in `next.config.ts` or `next.config.mjs`. Keep your other settings.

<!--@include: ./.vitepress/quick-start/NextHeaders.md-->

Restart with `npm run dev`.

</div>
<div v-show="setup === 'nuxt'">

Add `routeRules` to `nuxt.config.ts`. Keep your existing routes and modules.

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

Restart with `npm run dev`.

</div>
<div v-show="setup === 'angular'">

In `angular.json`, find your app under `projects`. Merge this into `architect.serve.options`, creating `options` if needed.

```json
{
  "headers": {
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp"
  }
}
```

Restart with `npx ng serve`.

</div>
<div v-show="setup === 'cdn'">

Create a file named `_headers` beside `index.html`.

```text
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
```

With Node.js installed, run this command in that folder. Leave the preview server running for step 3.

```bash
npx wrangler pages dev .
```

</div>
<div v-show="['vanilla', 'react', 'vue', 'svelte', 'solid'].includes(setup)">

<div v-show="setup === 'vanilla'">

Create `vite.config.js` beside `package.json`. If it exists, merge the settings below.

<!--@include: ./.vitepress/ViteHeaders.md-->

</div>
<div v-show="setup !== 'vanilla'">

In `vite.config.js` or `vite.config.ts`, add this property inside `defineConfig({ … })`. Keep your existing `plugins` and other server settings.

```js
server: {
  headers: {
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp",
  },
},
```

</div>

Restart with `npm run dev`.

</div>

<span id="verify"></span>

Open the URL your server printed. In the browser console, enter `window.crossOriginIsolated`. If you see `true`, you’re ready to save a row. If you see `false`, [check the HTML response](/troubleshooting#sharedarraybuffer).

## 3. Save a row and read it back {#usage}

<span id="basic-usage"></span>

<div v-show="setup === 'vanilla'">

Put this code in `src/main.js` or `src/main.ts`. You’ll save Alice’s contact details in a database called `quick-start` and find her by ID.

<!--@include: ./.vitepress/theme/components/home-demo/FirstQuery.md-->

</div>
<div v-show="setup === 'cdn'">

Save this as `index.html`. Open the localhost URL from step 2 so the browser receives the headers. The page saves Alice’s contact details in a database called `quick-start` and finds her by ID.

```html
<!doctype html>
<title>Web SQLite</title>
<script type="importmap">
  {
    "imports": {
      "web-sqlite-js": "https://cdn.jsdelivr.net/npm/web-sqlite-js@3.0.0/dist/index.js"
    }
  }
</script>
<script type="module">
  <!--@include: ./.vitepress/quick-start/run-query.js-->
  await runQuery();
</script>
<p>Open the browser console to see the saved row.</p>
```

</div>
<div v-show="setup === 'react'">

Copy both files into `src/` in a React + TypeScript project. In `src/App.tsx`, `SqlProvider` opens the database. The `Tasks` component reads the list with `useQuery` and saves each new title with `useExec`. [Try the React form](/frameworks/react#todos).

::: code-group

<<< ./frameworks/examples/React.tsx [App.tsx]

<<< ./frameworks/examples/todos.ts [todos.ts]

:::

</div>
<div v-show="setup === 'next'">

Create `app/tasks/page.tsx` and `app/tasks/todos.ts` under your App Router root. Keep `"use client"` at the top of the page so `SqlProvider` and its hooks run in a Client Component. Open `/tasks`. [See the Next.js setup](/frameworks/next#provider).

::: code-group

<<< ./frameworks/examples/React.tsx [page.tsx]

<<< ./frameworks/examples/todos.ts [todos.ts]

:::

If TypeScript cannot resolve `web-sqlite-js/react`, set `compilerOptions.moduleResolution` to `"bundler"` in `tsconfig.json`.

</div>
<div v-show="setup === 'vue'">

Copy all three files into `src/`. Register `createSql` in `src/main.ts` before mounting to the Vite starter's `#app` element. In `src/App.vue`, the composables share that connection. [Run the Vue example](/frameworks/vue#todos).

::: code-group

<<< ./frameworks/examples/vue-main.ts [main.ts]

<<< ./frameworks/examples/Vue.vue [App.vue]

<<< ./frameworks/examples/todos.ts [todos.ts]

:::

</div>
<div v-show="setup === 'nuxt'">

Put `Vue.vue` and `todos.ts` together in `app/features/tasks/`. Register `createSql` in `app/plugins/sql.ts` so the component can inject it during server rendering and hydration. Only the browser opens the database.

Render `<NuxtPage />` in `app/app.vue`, create `app/pages/tasks.vue` and open `/tasks`. [See the Nuxt setup](/frameworks/nuxt#provider).

::: code-group

```ts [plugins/sql.ts]
import { createSql } from "web-sqlite-js/vue";
import { releases } from "~/features/tasks/todos";

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createSql("todos-vue", { releases }));
});
```

```vue [pages/tasks.vue]
<script setup lang="ts">
import Tasks from "~/features/tasks/Vue.vue";
</script>

<template><Tasks /></template>
```

<<< ./frameworks/examples/Vue.vue [Vue.vue]

<<< ./frameworks/examples/todos.ts [todos.ts]

:::

</div>
<div v-show="setup === 'angular'">

Copy both files into `src/app/`. The standalone component in `src/app/app.ts` registers `provideSql` and calls `inject(Sql)`. The template reads the resulting signals. Keep your project's root selector and class name. [Run the Angular example](/frameworks/angular#todos).

::: code-group

<<< ./frameworks/examples/Angular.ts [app.ts]

<<< ./frameworks/examples/todos.ts [todos.ts]

:::

</div>
<div v-show="setup === 'solid'">

Copy both files into `src/`. In `src/App.tsx`, place `Tasks` inside `SqlProvider` and read `list.rows()` in JSX so the list follows the query result. [Run the SolidJS example](/frameworks/solid#todos).

::: code-group

<<< ./frameworks/examples/Solid.tsx [App.tsx]

<<< ./frameworks/examples/todos.ts [todos.ts]

:::

</div>
<div v-show="setup === 'svelte'">

Copy both files into `src/`. In `src/App.svelte`, call `provideSql` before `useQuery` during component initialization. Svelte subscribes to the result through `$list`. [Run the Svelte example](/frameworks/svelte#todos).

::: code-group

<<< ./frameworks/examples/Svelte.svelte [App.svelte]

<<< ./frameworks/examples/todos.ts [todos.ts]

:::

</div>

<span id="result"></span>

<div v-show="setup !== 'vanilla' && setup !== 'cdn'">

Type a new title such as `Pack water` and choose **Add**. Look for it in the list and beside **Latest**.

**Reload the page without submitting again.** The form starts empty, but your task reappears in both places. The component read it from SQLite when it started up.

</div>
<div v-show="setup === 'vanilla' || setup === 'cdn'">

The two `db.exec` calls create a table and insert Alice. `db.query` returns an array of matching rows. You should see one row in the browser console.

```json
[{ "id": 1, "username": "Alice", "email": "alice@example.com" }]
```

How can you tell the browser kept Alice’s row? The insert could recreate it on every visit.

**Remove both `db.exec(...)` calls.** Leave the query in place and reload the same URL in the same browser profile. You should see Alice again. [`db.close()`](/api/close) closed the connection and left the file in your browser.

</div>

### What can you do with that row? {#next-steps}

<div v-show="setup === 'vanilla' || setup === 'cdn'">

[Change Alice’s email and check the result](/essentials#execute). The exercise uses a temporary table so the contact you just saved stays intact.

</div>
<div v-show="setup !== 'vanilla' && setup !== 'cdn'">

Keep the app open and [inspect the row in DevTools](/devtools#examples). You can compare the table with the two views in your app.

</div>

Missing a row after reloading? [Check the address and database name](/troubleshooting#missing-data) before inserting again.

<details>
<summary>More ways to work with your data</summary>

- <span id="try-it"></span>[Practice SQL](/#practice) or [build a notes app](/tutorials/notes).
- <span id="transactions"></span>[Save two changes together](/transactions) or [download a copy](/api/download).
- <span id="debug-mode"></span>[Debug SQL](/debugging), <span id="logging"></span><span id="subscribe-to-log-events"></span>[subscribe to logs](/debugging#subscribe-to-log-events) or <span id="filter-by-log-level"></span>[filter by level](/debugging#filter-by-log-level).

</details>
