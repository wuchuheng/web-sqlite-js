---
description: Choose your framework and run a local SQLite task list with React, Vue 3, Angular, SolidJS, Svelte, Next.js, Nuxt or plain JavaScript.
next: false
---

# Frameworks

Choose your setup below to try the task list in the guide and copy the files into your project. Add a task, check it off and reload the page. Find it under **Completed**, then uncheck it to put it back on your list.

## Choose your setup {#adapters}

<div class="framework-grid">
  <a href="/frameworks/react.html"><strong>React</strong><span>Context and hooks</span></a>
  <a href="/frameworks/vue.html"><strong>Vue 3</strong><span>Plugin and composables</span></a>
  <a href="/frameworks/angular.html"><strong>Angular</strong><span>Service and signals</span></a>
  <a href="/frameworks/solid.html"><strong>SolidJS</strong><span>Reactive accessors</span></a>
  <a href="/frameworks/svelte.html"><strong>Svelte</strong><span>Context and stores</span></a>
  <a href="/frameworks/next.html"><strong>Next.js</strong><span>Client Components</span></a>
  <a href="/frameworks/nuxt.html"><strong>Nuxt</strong><span>One plugin across routes</span></a>
  <a href="/frameworks/vanilla.html"><strong>Vanilla JavaScript</strong><span>Vite and npm</span></a>
  <a href="/frameworks/cdn.html"><strong>HTML + CDN</strong><span>A single HTML file</span></a>
</div>

::: details Which import goes in my project?
The `web-sqlite-js` package includes all five adapters. Each guide shows where to [set the two HTTP headers](/deployment#headers) for your app.

- React 18 (from 18.3.1), React 19 and Next.js use `web-sqlite-js/react`.
- Vue 3 (from 3.5) and Nuxt use `web-sqlite-js/vue`.
- Angular 21 uses `web-sqlite-js/angular`.
- SolidJS 1 (from 1.9) uses `web-sqlite-js/solid`.
- Svelte 5 uses `web-sqlite-js/svelte`.

For plain JavaScript, import `openDB` as the default export from [`web-sqlite-js` with Vite](/frameworks/vanilla#start-with-one-form) or from the [CDN URL](/frameworks/cdn#provider).

:::

## useQuery and the other hooks {#operations}

<span id="share-one-connection"></span>

Check a task in the [React example](/frameworks/react#todos). The checkbox handler calls a function returned by [`useExec`](#typed-writes) to set `done` to `1` in SQLite.

<span id="signatures"></span><span id="retry-a-read"></span>

Once the write commits, the app calls `refresh()` on both queries. [`useQuery`](/frameworks/react#query) reads the updated list and [`useFirst`](/frameworks/react#first) reads the count of unfinished tasks, now one lower.

If a read fails after a successful save, [retry the read](/tutorials/hooks). The change is already saved. When adding a task, submitting the form again would insert it twice.

- [`useDb`](/frameworks/react#db) tells you when the connection is ready.
- [`useTransaction`](/frameworks/react#transaction) saves several tasks together.

<span id="angular-service"></span>

In [Angular](/frameworks/angular#provider), inject `Sql` and call `query`, `first`, `exec` or `transaction` on the service.

### Three ways to write with useExec {#typed-writes}

<span id="exec-single"></span><span id="exec-tuple"></span><span id="exec-dynamic"></span>

`useExec` returns a function that runs the write when you call it. The React task list uses three forms.

- **Add a task.** The submit handler passes one title to `add(text)`.
- **Rename a task.** Pass the new title, the task ID and the revision from the start of the edit as separate arguments.
- **Check or delete a task.** Pass the task and the action so the function can choose which SQL to run.

See the three examples in [React](/frameworks/react#exec), [Vue](/frameworks/vue#exec), [SolidJS](/frameworks/solid#exec), [Svelte](/frameworks/svelte#exec), [Next.js](/frameworks/next#exec), [Nuxt](/frameworks/nuxt#exec) or [Angular’s `sql.exec`](/frameworks/angular#exec).

<span id="what-does-the-browser-own"></span>

The [database file](/storage) stays in this browser profile for this site. Sharing tasks across devices requires your own sync.
