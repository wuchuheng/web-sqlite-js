---
description: Build a SolidJS todo app with SqlProvider from web-sqlite-js/solid. Use Solid accessors to keep the list and remaining count in sync.
prev:
  text: All frameworks
  link: /frameworks/
next:
  text: SolidJS · Build a notes app
  link: /blog/solid-sqlite
---

# SolidJS

When you check off a task, the number of tasks left changes. In Solid, where you read a query result determines which part of the screen updates.

## Try the todo app {#todos}

Add `Pack water`. Select **Active** and check the task. It disappears from **Active**, and the remaining count drops by one. Choose **Reload**, then select **Completed** to confirm that the task is still checked.

The **App.tsx** and **todos.ts** tabs below the demo contain the two complete files. If the code is cut off, choose **Show full source**.

<LiveExample src="/demos/solid-todos.html" name="SolidJS todo list">

::: code-group

<<< ./examples/Solid.tsx [App.tsx]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

Uncheck `Pack water`, then select **Active** to see it again. In **App.tsx**, follow `list.rows()` from the query to the loop that displays the matching tasks.

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

In a Solid + TypeScript project, [set the Vite headers](/deployment#vite) and copy both complete files from [the example](#todos) to `src/`. Keep `src/index.tsx` rendering `App` and start Vite with `npx vite`.

For the same layout, save <a href="/labs/todos.css" download="todos.css">todos.css</a> next to `src/index.tsx` and add `import "./todos.css";` to that file.

## Connect with SqlProvider {#provider}

The provider wraps `Tasks` once. It opens the file on mount, applies the schema from `todos.ts` and closes the connection when Solid disposes it.

**Source walkthrough.** Keep the full form in place. The following excerpts explain the imports from `web-sqlite-js/solid` and how the form uses them.

```tsx
export default function App() {
  return (
    <SqlProvider db="todos-solid" releases={releases}>
      <Tasks />
    </SqlProvider>
  );
}
```

## How does Solid track the list? {#share-the-result}

`Tasks` sets up two queries once. After a checkbox change commits, `taskActions` calls `list.refresh()` and `remaining.refresh()` to read the list and count again. Solid updates the parts of the page that read those results through functions called accessors.

### useDb · Wait for the database {#db}

Read the accessors inside JSX so Solid can update the view when the provider finishes opening the file.

```tsx
const db = useDb();
```

Use `db.loading()` to disable the form during opening. Then read `db.error()` for a failure or `db.sqlite()` for the open connection. The form uses a separate signal while it saves a task.

### useQuery · Read a list in JSX {#query}

In `Tasks`, `useQuery<Todo>(all)` reads one `Todo` per row. Here’s the query from `todos.ts`.

```tsx
const list = useQuery<Todo>(
  "SELECT id, title, done, revision FROM todos ORDER BY id",
);
```

Check `list.loading()` and `list.error()` first. The result starts as `undefined`. A successful read gives you a `Todo[]`, including `[]` for an empty list.

Select **Completed**. The app filters the rows it already has without rerunning the query. Because `visible()` reads both `rows()` and `view().filter`, Solid updates the loop when either changes.

```tsx
const rows = () => list.rows() ?? [];
const visible = () => matching(rows(), view().filter);
```

```tsx
<ul>
  <For each={visible()}>{(task) => <li>{task.title}</li>}</For>
</ul>
```

Keep `list.rows()` inside an accessor or JSX. If you save the result in a plain variable during setup, you keep just that first value.

::: details Filter in SQL instead
Import `createSignal` from `solid-js` and pass a getter for the bindings. The query starts with active tasks (`done = 0`). Calling `setDone(1)` reruns the query for completed tasks.

```tsx
const [done, setDone] = createSignal(0);
const filtered = useQuery<Todo>(
  `SELECT id, title, done, revision
   FROM todos WHERE done = ? ORDER BY id`,
  () => [done()],
);
```

:::

### useFirst · Count the tasks left {#first}

The count covers every unfinished task, even if you’re viewing **Completed**. Here’s `useFirst` with `count` expanded from `todos.ts`.

```tsx
const remaining = useFirst<{ count: number }>(
  "SELECT COUNT(*) AS count FROM todos WHERE done = 0",
);
```

Check `remaining.loading()` and `remaining.error()`. Read `remaining.row()` in JSX so the label updates.

```tsx
<p>{remaining.row()?.count ?? "…"} remaining</p>
```

Before the first read finishes, `remaining.row()` is `undefined`. A successful query with no rows would give `null`. This aggregate always produces a row, even for a count of zero.

### useExec · Three ways to save a task {#exec}

Declare the actions once during setup. Run the writes from button and form handlers, outside reactive effects.

<!--@include: ./_exec.txt-->

<!--@include: ./_transaction.txt-->

Read `batch.loading()` and `batch.error()` to track the transaction itself.

<!--@include: ./_rollback.txt-->

Inspect the rows under **todos-solid → Tables → todos** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>.

<span id="continue"></span>
