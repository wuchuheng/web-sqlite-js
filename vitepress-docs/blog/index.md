---
description: Build a browser notes app with web-sqlite-js in React, Vue 3, Angular, SolidJS, Svelte, Next.js, Nuxt or one HTML file. Try the app and copy its source.
---

# Blog

<span id="two-articles-for-each-environment"></span>

## Build a notes app with web-sqlite-js {#notes-app}

Pick the framework you use. Each article takes you from a working demo to your own app. Save a note in a notebook, reload the page and read it back from SQLite in your browser.

<div class="framework-grid">
  <a href="/blog/react-sqlite.html"><strong>React</strong><span>Save on submit with hooks</span></a>
  <a href="/blog/vue-sqlite.html"><strong>Vue 3</strong><span>Render saved notes with v-for</span></a>
  <a href="/blog/angular-sqlite.html"><strong>Angular</strong><span>Update the list with signals</span></a>
  <a href="/blog/solid-sqlite.html"><strong>SolidJS</strong><span>Read rows with accessors</span></a>
  <a href="/blog/svelte-sqlite.html"><strong>Svelte</strong><span>Subscribe to a query store</span></a>
  <a href="/blog/next-sqlite.html"><strong>Next.js</strong><span>Open SQLite in a Client Component</span></a>
  <a href="/blog/nuxt-sqlite.html"><strong>Nuxt</strong><span>Share a connection across pages</span></a>
  <a href="/blog/cdn-sqlite.html"><strong>HTML + CDN</strong><span>Run the app in one file</span></a>
</div>

Use sample text. The demos on this site share the `article-books` database in your browser profile. Save a note in React, then open the Vue example in the same tab. You’ll find the same note there.

## Did SQLite really save that row?

A page can recreate its sample data every time it loads. [Try a reload experiment](/blog/sqlite-after-reload) with a phrase the app can’t guess, then check the downloaded database independently.

## SQLite WASM in React web apps

[Build a React Todo app and debug it in Chrome DevTools](/blog/react-sqlite-wasm). Start with Vite, then follow each task from the form to a SQLite row and back after reopening the app.
