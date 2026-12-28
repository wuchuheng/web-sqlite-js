---
pageClass: quick-start
outline: 2
description: Install web-sqlite-js, configure HTTP response headers for your framework and run SQLite in the browser. Choose a JavaScript, framework or plain HTML example.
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

Save a row in your browser and read it back after a reload. These examples and the [Playground](/#playground) use **Web SQLite 2.6.1**.

**Upgrading from 2.3.x or 2.4.0-beta.0?** Back up your data first. Web SQLite uses a [different OPFS directory](/releases#version-files) and leaves older databases in place. It does not import those rows automatically.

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

Create an empty folder with an `index.html` file. The example in step 3 loads Web SQLite from jsDelivr, so you can skip the npm install.

<a href="/examples/cdn.html" target="_blank" rel="noopener">Open a working HTML example</a>

</div>
<div v-show="setup !== 'cdn'">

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

Serve your page over HTTPS or localhost. These two headers on the HTML response enable the shared memory SQLite needs.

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

<details>
<summary id="verify">Check the headers</summary>

In your page’s browser console, `window.crossOriginIsolated` should return `true`. If it returns `false`, [check the HTML response](/troubleshooting#sharedarraybuffer).

</details>

## 3. Use SQLite {#usage}

<span id="basic-usage"></span>

<div v-show="setup === 'vanilla'">

Run this in `src/main.js` or `src/main.ts` to save a row locally and read it back.

<!--@include: ./.vitepress/theme/components/home-demo/FirstQuery.md-->

</div>
<div v-show="setup === 'cdn'">

Save this as `index.html`, then open the localhost URL from step 2. Opening the file directly skips the headers.

```html
<!doctype html>
<title>Web SQLite</title>
<script type="importmap">
  {
    "imports": {
      "web-sqlite-js": "https://cdn.jsdelivr.net/npm/web-sqlite-js@2.6.1/dist/index.js"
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
<div v-show="setup === 'react' || setup === 'next'">

<p v-if="setup === 'next'">Try this in <code>app/page.tsx</code> or <code>src/app/page.tsx</code>. Click <strong>Run SQL</strong> to open the database in the browser.</p>
<p v-else>Try this in <code>src/App.jsx</code> or <code>src/App.tsx</code>. Click <strong>Run SQL</strong> to save and read a row.</p>

```jsx
"use client";

import { useState } from "react";

<!--@include: ./.vitepress/quick-start/run-query.js-->
export default function App() {
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      await runQuery();
    } finally {
      setBusy(false);
    }
  }

  return <button disabled={busy} onClick={run}>Run SQL</button>;
}
```

</div>
<div v-show="setup === 'vue' || setup === 'nuxt'">

<p>Try this in <code>{{ setup === 'nuxt' ? 'app/app.vue' : 'src/App.vue' }}</code>. The query runs when the component mounts in your browser.</p>

```vue
<script setup>
import { onMounted } from "vue";

<!--@include: ./.vitepress/quick-start/run-query.js-->
onMounted(runQuery);
</script>

<template>
  <p>Open the browser console to see the saved row.</p>
</template>
```

</div>
<div v-show="setup === 'angular'">

Try this in `src/app/app.ts`. Keep the component class name and selector used by your app.

```ts
import { afterNextRender, Component } from "@angular/core";

<!--@include: ./.vitepress/quick-start/run-query.js-->
@Component({
  selector: "app-root",
  template: "<p>Open the browser console to see the saved row.</p>",
})
export class App {
  constructor() {
    afterNextRender(() => { void runQuery(); });
  }
}
```

</div>
<div v-show="setup === 'solid'">

Try this in `src/App.tsx` or `src/App.jsx`. The query runs once when the component mounts.

```tsx
import { onMount } from "solid-js";

<!--@include: ./.vitepress/quick-start/run-query.js-->
export default function App() {
  onMount(() => { void runQuery(); });
  return <p>Open the browser console to see the saved row.</p>;
}
```

</div>
<div v-show="setup === 'svelte'">

Try this in `src/App.svelte`. The query runs when the component mounts.

```svelte
<script>
import { onMount } from "svelte";

<!--@include: ./.vitepress/quick-start/run-query.js-->
onMount(() => { void runQuery(); });
</script>

<p>Open the browser console to see the saved row.</p>
```

</div>

<span id="result"></span>**Expected output** in the browser console

```json
[{ "id": 1, "username": "Alice", "email": "alice@example.com" }]
```

**Check that the row was saved.** After Alice appears, remove both `db.exec(...)` calls. Reload the same URL in the same browser profile and run the query again. You should still see Alice. [`db.close()`](/api/close) closes the connection and leaves the database file in the browser.

### Related guides {#next-steps}

- <span id="try-it"></span>[Try SQL in the playground](/#practice)
- [Build a notes app](/tutorials/notes) or [choose a framework](/frameworks/)
- [Read the saved row after a reload](/storage#check-persistence)
- [Download the current database](/api/download) or [get a SQLite `File` in your app](/api/export)
- [Create, read, update and delete a row](/essentials)
- <span id="transactions"></span>[Keep two changes together with a transaction](/transactions)
- <span id="debug-mode"></span>[Debug SQL](/debugging), <span id="logging"></span><span id="subscribe-to-log-events"></span>[subscribe to logs](/debugging#subscribe-to-log-events) or <span id="filter-by-log-level"></span>[filter by level](/debugging#filter-by-log-level)
- [Inspect an open database in DevTools](/devtools)
- [Check browser compatibility](/browser-compatibility)
- [Configure HTTP headers for deployment](/deployment)
