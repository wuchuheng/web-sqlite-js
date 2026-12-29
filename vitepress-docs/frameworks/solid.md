---
description: Build a SolidJS todo app with SqlProvider from web-sqlite-js/solid. Save tasks, refresh queries and verify a transaction in the browser.
---

# SolidJS

Use `SqlProvider` and `useQuery` from `web-sqlite-js/solid`. The interesting part is where you call `list.rows()`. Move that one call and **Latest** can change while the list stays frozen.

## Try the todo app {#todos}

Add one fresh title such as `Pack water`. The list and **Latest** should both show it. Choose **Reload** to make sure the task comes back.

<LiveExample src="/demos/solid-todos.html" name="SolidJS todo list">

::: code-group

<<< ./examples/Solid.tsx [App.tsx]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

The running example updates both views. To see how they could disagree, try changing just the list in a local copy.

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

[Set the Vite headers](/getting-started?setup=solid#setup-http-headers) and copy both files to `src/`. Keep `src/index.tsx` rendering `App`.

## Connect with SqlProvider {#provider}

Wrap `Tasks` once. The provider opens the file on mount, applies the schema from `todos.ts` and closes the connection when Solid disposes it.

```tsx
import { SqlProvider } from "web-sqlite-js/solid";
import { releases } from "./todos";

export default function App() {
  return (
    <SqlProvider db="todos-solid" releases={releases}>
      <Tasks />
    </SqlProvider>
  );
}
```

## Why would only one view change? {#share-the-result}

A Solid component sets up its queries once. Each query exposes functions called accessors. Where you call an accessor determines which part of the page follows the result.

### useDb · Wait for the database {#db}

Import `useDb` from `web-sqlite-js/solid`. Read the accessors inside JSX so Solid can update the view when the provider finishes opening the file.

```tsx
const db = useDb();
```

Use `db.loading()` to disable the form during opening. Then read `db.error()` for a failure or `db.sqlite()` for the open connection. The form uses a separate signal while it saves a task.

### useQuery · Read a list in JSX {#query}

Start with this version of `Tasks`. The type parameter describes a single row.

```tsx
import { For } from "solid-js";
import { useQuery } from "web-sqlite-js/solid";

type Todo = { id: number; title: string };

function Tasks() {
  const list = useQuery<Todo>("SELECT id, title FROM todos ORDER BY id");

  return (
    <main>
      <p>{list.loading() ? "Reading…" : list.error()?.message}</p>
      <ol>
        <For each={list.rows()}>{(task) => <li>{task.title}</li>}</For>
      </ol>
    </main>
  );
}
```

The first read runs in the browser. `list.rows()` starts as `undefined`. After success you get a `Todo[]`, including `[]` for no matches. `list.refresh()` repeats the current read.

For a reactive filter, import `createSignal` from `solid-js` and pass a getter for the bindings. Each change to `afterId()` supplies a new number for `?`.

```tsx
const [afterId, setAfterId] = createSignal(0);
const list = useQuery<Todo>(
  "SELECT id, title FROM todos WHERE id > ? ORDER BY id",
  () => [afterId()],
);
```

Try `setAfterId(1)` from a button. The list should skip the first ID.

### useFirst · Show one task {#first}

Add `useFirst`, `useExec` and `useTransaction` to the `web-sqlite-js/solid` import for the next three examples. Place this read beside `list` in `Tasks`. Calling `latest.row()` in JSX keeps the label up to date.

```tsx
const latest = useFirst<Todo>(
  "SELECT id, title FROM todos ORDER BY id DESC LIMIT 1",
);

const label = () =>
  latest.loading()
    ? "Reading…"
    : (latest.error()?.message ?? latest.row()?.title ?? "No tasks yet");
```

Render `<p>Latest: {label()}</p>`. Before the first result, `row()` returns `undefined`. A successful read gives one task or `null`. Use `latest.refresh()` to repeat it.

Now try moving `const rows = list.rows()` into setup and rendering `<For each={rows}>` in your local copy of the full app. Add a task. **Latest** changes, but the loop holds the original value. Check **todos-solid → Tables → todos** in [DevTools](/devtools), then put `list.rows()` back inside `<For>`.

### useExec · Three ways to save a task {#exec}

Import `useExec` from `web-sqlite-js/solid`. Declare each function in `Tasks` and call it from the form handler, outside reactive effects.

<!--@include: ./_exec.txt-->

![One submit saves a task. Refreshing both reads updates the list and the latest task.](/diagrams/framework-todos.svg)

### useTransaction · Commit the whole batch {#transaction}

Try `Map, Camera`. Declare the action alongside `add` and call it for multiple titles.

```tsx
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

Use `tx` for each statement. If the callback throws, the batch rolls back and the form handler receives the error. Success resolves with the callback’s result after commit. `batch.loading()` and `batch.error()` track this action independently.

## Verify a rollback {#clean-up-and-verify}

Try `Boots, Map` with a new first title and a duplicate second one. The error leaves the callback, rolling back the first insert. Choose **Refresh**. The list should have no `Boots` and **Latest** should still show `Camera`.

## Continue

[Follow a notebook and its notes through a join](/blog/solid-relational). If your SolidJS version falls outside the [supported range](/frameworks/#adapters), use the [core API](/api/open-db).
