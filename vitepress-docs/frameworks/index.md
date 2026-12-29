---
description: Connect Web SQLite to React, Vue 3, SolidJS, Svelte, Angular, Next.js or Nuxt. Choose the right provider, run a todo app and inspect the saved tasks.
---

# Frameworks

Pick [your framework](#operations) and add one task to the running example. Reload the page. The form starts empty, but your task is still there. SQLite saved it in this browser.

## Install and connect {#adapters}

```bash
npm install web-sqlite-js
```

One package contains all the adapters. Import setup and queries from your framework’s entry. In your own project, serve the page over HTTPS or localhost with [both isolation headers](/getting-started#setup-http-headers).

::: details Which framework versions can I use?
Use React 18.3.1 or later in the 18.x line, React 19.x, Vue 3.5 or later in the 3.x line, Solid 1.9 or later in the 1.x line, Svelte 5.x or Angular 21.x. Next.js uses the React adapter and Nuxt uses the Vue adapter.
:::

For plain HTML, follow [HTML + CDN](/frameworks/cdn). It runs without npm. For a framework without a supported adapter, use the [core API](/api/open-db).

## useQuery, useFirst, useExec and useTransaction {#operations}

Start with `useQuery` to list the saved tasks. Follow the links in your framework’s row to read a single task, save one or commit a batch.

| Framework                                                   | Read, write and commit                                                                                                                                                              |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [React](/frameworks/react) <br> `web-sqlite-js/react`       | [`useQuery`](/frameworks/react#query) · [`useFirst`](/frameworks/react#first) · [`useExec`](/frameworks/react#exec) · [`useTransaction`](/frameworks/react#transaction)             |
| [Vue 3](/frameworks/vue) <br> `web-sqlite-js/vue`           | [`useQuery`](/frameworks/vue#query) · [`useFirst`](/frameworks/vue#first) · [`useExec`](/frameworks/vue#exec) · [`useTransaction`](/frameworks/vue#transaction)                     |
| [SolidJS](/frameworks/solid) <br> `web-sqlite-js/solid`     | [`useQuery`](/frameworks/solid#query) · [`useFirst`](/frameworks/solid#first) · [`useExec`](/frameworks/solid#exec) · [`useTransaction`](/frameworks/solid#transaction)             |
| [Svelte](/frameworks/svelte) <br> `web-sqlite-js/svelte`    | [`useQuery`](/frameworks/svelte#query) · [`useFirst`](/frameworks/svelte#first) · [`useExec`](/frameworks/svelte#exec) · [`useTransaction`](/frameworks/svelte#transaction)         |
| [Angular](/frameworks/angular) <br> `web-sqlite-js/angular` | [`sql.query`](/frameworks/angular#query) · [`sql.first`](/frameworks/angular#first) · [`sql.exec`](/frameworks/angular#exec) · [`sql.transaction`](/frameworks/angular#transaction) |
| [Next.js](/frameworks/next) <br> `web-sqlite-js/react`      | [`useQuery`](/frameworks/next#query) · [`useFirst`](/frameworks/next#first) · [`useExec`](/frameworks/next#exec) · [`useTransaction`](/frameworks/next#transaction)                 |
| [Nuxt](/frameworks/nuxt) <br> `web-sqlite-js/vue`           | [`useQuery`](/frameworks/nuxt#query) · [`useFirst`](/frameworks/nuxt#first) · [`useExec`](/frameworks/nuxt#exec) · [`useTransaction`](/frameworks/nuxt#transaction)                 |

### What happens when you add a task? {#signatures}

The provider opens the database. `useDb()` exposes the connection as `sqlite` and reports whether it’s still opening (`loading`) or failed (`error`). Each query tracks its own progress.

The form inserts one row. The list shows every task, while **Latest** shows just the newest one. Those views run two different queries against the same file.

- `useQuery<Todo>(sql, params?)` fills `list.rows` with an array. An empty table gives `[]`.
- `useFirst<Todo>(sql, params?)` fills `latest.row` with one task or `null`.
- [`useExec<string>(sql)`](#typed-writes) returns a function. The submit handler calls `await add(title)` once.
- `useTransaction()` lets the form save several tasks together. If one insert fails, the whole batch rolls back.

Each read starts automatically. Check `loading` and `error` before rendering the result. When the SQL or parameter values change, the hook reads again. After you save a task, call `list.refresh()` and `latest.refresh()` to update both views.

[Follow one click in the React tutorial](/tutorials/hooks) to see when each query runs.

### Angular service {#angular-service}

In [Angular](/frameworks/angular#provider), use `inject(Sql)`. Declare `sql.query` and `sql.first` in field initializers and read their signals in the template. Call `sql.exec` or `sql.transaction` from the submit handler.

## Share one connection

Put the provider above the form and the list. In Vue and Nuxt, install the plugin once for the app. The first migration creates the table before either view reads it.

![The provider shares a browser database with the task list and form. After a successful write, refresh both reads.](/diagrams/framework-todos.svg)

### Retry a read {#retry-a-read}

If the insert succeeded but the list failed to load, choose **Refresh**. It repeats both reads without submitting the form again.

## useExec · Three ways to save a task {#typed-writes}

Use the `useExec` import from [React](/frameworks/react#exec), [Vue](/frameworks/vue#exec), [Solid](/frameworks/solid#exec) or [Svelte](/frameworks/svelte#exec). The examples use the todo table from the running app. Angular uses [`sql.exec`](/frameworks/angular#exec).

<!--@include: ./_exec.txt-->

## What does the browser own?

The provider closes the connection when its owner unmounts. The [file](/storage) stays in this browser profile for this site. Another device has its own database. An app that needs to share tasks across devices must arrange its own sync.
