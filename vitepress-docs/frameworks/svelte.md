---
description: Build a Svelte todo app with provideSql from web-sqlite-js/svelte. Read a task list and remaining count through Svelte stores.
prev:
  text: All frameworks
  link: /frameworks/
next:
  text: Svelte · Build a notes app
  link: /blog/svelte-sqlite
---

# Svelte

Save a task from a Svelte form. After the write succeeds, the app calls `list.refresh()` and `remaining.refresh()` together. The template reads the updated tasks from `$list.rows` and the remaining count from `$remaining.row`.

## Try the todo app {#todos}

Enter `Pack water` and choose **Add**. Choose **Edit**, change the title to `Pack two bottles`, press Enter and check the task. Choose **Reload**, then **Completed**.

Look for `Pack two bottles` with its checkmark. Choose **Delete**, then **Undo**. The app switches to **All**, where the restored task is still checked.

To copy the example, use the **App.svelte** and **todos.ts** tabs below the app. If the code is cut off, choose **Show full source**.

<LiveExample src="/demos/svelte-todos.html" name="Svelte todo list">

::: code-group

<<< ./examples/Svelte.svelte [App.svelte]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

## Run it in your project {#start-with-one-form}

In a Svelte 5 project with TypeScript, install the package.

```bash
npm install web-sqlite-js
```

Copy both complete files from [the example](#todos) to `src/`. Keep `main.ts` mounting `App.svelte`.

For the same layout, save <a href="/labs/todos.css" download="todos.css">todos.css</a> next to `src/main.ts` and add `import "./todos.css";` to that file.

[Configure Vite](/deployment#vite) and start or restart it with `npx vite`.

## Connect with provideSql {#provider}

**Source walkthrough.** Keep the full form in `App.svelte`. The excerpts below follow its imports from `web-sqlite-js/svelte`.

The script sets up the context before creating any query stores. Svelte opens the database on mount, applies the schema in `todos.ts` and closes the connection when the provider is destroyed.

```ts
provideSql("todos-svelte", { releases });
```

If the form and list live in different components, put `provideSql` in their common parent. Keep the reads that you want to refresh together in the same scope.

## From the button to the store {#share-the-result}

In Svelte, `list` is the store and `$list` is its current value. You call methods on the store. The template subscribes to the value.

### useDb · Wait for the database {#db}

Call `useDb` in the component script after `provideSql`. Svelte subscribes to the store when you read `$db`.

```ts
const db = useDb();
```

Read `$db.loading` while the file opens, `$db.error` if it fails and `$db.sqlite` for the open connection. The form tracks a pending save separately with `view.saving`.

### useQuery · Render the saved tasks {#query}

The `list` store comes from `useQuery<Todo>(all)`. Here’s the SQL behind `all` in `todos.ts`.

```ts
const list = useQuery<Todo>(
  "SELECT id, title, done, revision FROM todos ORDER BY id",
);
```

Check `$list.loading` and `$list.error` before reading `$list.rows`. The rows start as `undefined`. A successful read gives you a `Todo[]`, including `[]` for an empty list.

In `App.svelte`, `$derived` keeps the displayed list in sync when the rows or the selected filter change. Switching filters uses the rows already in memory, so it doesn’t rerun the query.

```ts
const rows = $derived($list.rows ?? []);
const visible = $derived(matching(rows, view.filter));
```

The loop uses IDs as keys, so two tasks with identical titles still get separate checkboxes. Here’s the loop with just the titles.

```svelte
<ul>
  {#each visible as task (task.id)}
    <li>{task.title}</li>
  {/each}
</ul>
```

::: details Filter in SQL instead
To have SQLite filter the rows, pass a writable store as the second argument to `useQuery`. The initial value `[0]` selects active tasks. Calling `params.set([1])` from a handler reruns the query for completed tasks.

```ts
import { writable } from "svelte/store";

const params = writable([0]);
const filtered = useQuery<Todo>(
  `SELECT id, title, done, revision
   FROM todos WHERE done = ? ORDER BY id`,
  params,
);
```

:::

### useFirst · Count the tasks left {#first}

The `remaining` store supplies the number next to **My tasks**. The count covers all unfinished tasks, even when you’re viewing **Completed**.

```ts
const remaining = useFirst<{ count: number }>(
  "SELECT COUNT(*) AS count FROM todos WHERE done = 0",
);
```

Check `$remaining.loading` and `$remaining.error` alongside the list. The template reads the current result through `$remaining.row`.

```svelte
<p>{$remaining.row?.count ?? "…"} remaining</p>
```

Before the first read finishes, `$remaining.row` is `undefined`. A successful query with no rows would give `null`. This aggregate always returns a row, even when the count is zero.

### useExec · Three ways to save a task {#exec}

Declare each action in the component script. The handler calls the function directly, without a `$` prefix.

<!--@include: ./_exec.txt-->

<!--@include: ./_transaction.txt-->

Call `batch.transaction` on the store itself. Read `$batch.loading` and `$batch.error` in the template to follow the action.

<!--@include: ./_rollback.txt-->

Inspect the rows under **todos-svelte → Tables → todos** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>.

<span id="continue"></span>
