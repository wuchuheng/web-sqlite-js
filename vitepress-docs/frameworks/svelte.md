---
description: Build a Svelte todo app with provideSql from web-sqlite-js/svelte. Save tasks, refresh queries and verify a transaction in the browser.
---

# Svelte

In Svelte, the form calls `list.refresh()` and the list reads `$list.rows`. Try the two buttons to see when that dollar sign belongs. The stores and `provideSql` come from `web-sqlite-js/svelte`.

## Try the todo app {#todos}

Type a new title such as `Pack water`. Choose **Refresh**. The words stay in the field. Now choose **Add** once. The field clears and the title appears in the list.

<LiveExample src="/demos/svelte-todos.html" name="Svelte todo list">

::: code-group

<<< ./examples/Svelte.svelte [App.svelte]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

Both buttons refresh the list. Only one passes the form to the handler. Open **App.svelte** and follow `run()` first.

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

Use Svelte 5 with TypeScript, [configure Vite](/getting-started?setup=svelte#setup-http-headers) and copy both files to `src/`. Keep `main.ts` mounting `App.svelte`.

## Connect with provideSql {#provider}

In `App.svelte`, set up the context before you create any query stores. Svelte opens the database on mount, applies the schema in `todos.ts` and closes the connection when the provider is destroyed.

```svelte
<script lang="ts">
  import { provideSql } from "web-sqlite-js/svelte";
  import { releases } from "./todos";

  provideSql("todos-svelte", { releases });
</script>
```

If the form and list live in different components, put `provideSql` in their common parent. Keep the reads that you want to refresh together in the same scope.

## From the button to the store {#share-the-result}

In Svelte, `list` is the store and `$list` is its current value. You call methods on the store. The template subscribes to the value.

### useDb · Wait for the database {#db}

Call `useDb` in the component script after `provideSql`. Svelte subscribes to the store when you read `$db`.

```ts
import { useDb } from "web-sqlite-js/svelte";

const db = useDb();
```

Read `$db.loading` while the file opens, `$db.error` if it fails and `$db.sqlite` for the open connection. Keep a separate `saving` flag for the form.

### useQuery · Display a list {#query}

Add these lines to the same script, after the provider call. `Todo` describes one row.

```ts
import { useQuery } from "web-sqlite-js/svelte";

type Todo = { id: number; title: string };
const list = useQuery<Todo>("SELECT id, title FROM todos ORDER BY id");
```

The browser starts the read automatically. `$list.rows` is `undefined` before the first result, then a `Todo[]`. Svelte’s `{:else}` inside the loop handles an empty array.

```svelte
{#if $list.loading}
  <p>Reading tasks…</p>
{:else if $list.error}
  <p role="alert">{$list.error.message}</p>
{:else}
  <ol>
    {#each $list.rows ?? [] as task (task.id)}
      <li>{task.title}</li>
    {:else}
      <li>No tasks yet</li>
    {/each}
  </ol>
{/if}
```

For a filter, pass a store of bindings as the second argument. Replace the original `list` declaration with this version. Calling `params.set([1])` in an event handler runs the query with a new starting ID.

```ts
import { writable } from "svelte/store";

const params = writable([0]);
const list = useQuery<Todo>(
  "SELECT id, title FROM todos WHERE id > ? ORDER BY id",
  params,
);
```

### useFirst · Display the newest task {#first}

Use a separate store when the template only needs one row. Put the declaration in the script and the label below it in the markup.

```ts
import { useFirst } from "web-sqlite-js/svelte";

const latest = useFirst<Todo>(
  "SELECT id, title FROM todos ORDER BY id DESC LIMIT 1",
);
```

```svelte
<p>
  Latest: {$latest.loading ? "Reading…" :
    $latest.error?.message ?? $latest.row?.title ?? "No tasks yet"}
</p>
```

`$latest.row` starts as `undefined`. A successful read yields one task or `null`. Call `latest.refresh()` to repeat this query with its current bindings.

### useExec · Three ways to save a task {#exec}

Import `useExec` from `web-sqlite-js/svelte` in the component script. Call the function directly from the submit handler. It needs no store subscription.

<!--@include: ./_exec.txt-->

![One submit saves a task. Refreshing both reads updates the list and the latest task.](/diagrams/framework-todos.svg)

### useTransaction · Save several tasks together {#transaction}

Try `Map, Camera`. The form switches to a transaction so that both titles must succeed together.

```ts
import { useTransaction } from "web-sqlite-js/svelte";

const batch = useTransaction();

async function saveBatch(titles: string[]) {
  await batch.transaction(async (tx) => {
    for (const title of titles) {
      await tx.exec("INSERT INTO todos(title) VALUES (?)", [title]);
    }
  });
  await Promise.all([list.refresh(), latest.refresh()]);
}
```

`$batch.loading` and `$batch.error` track the transaction. Its promise resolves with the callback’s result after commit. Let errors escape the callback so SQLite rolls back the batch. The submit handler can then display the failure.

## Verify a rollback {#clean-up-and-verify}

Enter `Boots, Map` with an unused first title and a repeated second one. The duplicate error leaves the callback and the batch rolls back. Choose **Refresh**. `Camera` should still be latest and `Boots` should be absent.

Choose **Reload**. Fresh stores read the saved rows from `todos-svelte`. You can inspect that file under **todos-svelte → Tables → todos** in [Web SQLite DevTools](/devtools).

## Continue

[Save a notebook and its first note together](/blog/svelte-relational). If your Svelte version falls outside the [supported range](/frameworks/#adapters), use the [core API](/api/open-db).
