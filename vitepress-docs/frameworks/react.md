---
description: Build a React todo app with SqlProvider from web-sqlite-js/react. Edit tasks, count what’s left and check the result after a reload.
prev:
  text: All frameworks
  link: /frameworks/
next:
  text: React · Build a notes app
  link: /blog/react-sqlite
---

# React

Check off a task in React. The list remembers the checkmark, the count drops by one and the change survives a reload. Two queries and one write make that work.

## Try the todo app {#todos}

Enter `Pack water` and press Enter. Choose **Edit**, change the title to `Pack water, two bottles` and choose **Save**.

Check the task. When the remaining count drops by one, choose **Reload**. Under **Completed**, look for the edited title with its checkmark still in place. Uncheck it, then choose **Active** to see it again.

The **App.tsx** and **todos.ts** tabs below the app contain both files. If the code is cut off, choose **Show full source**.

<LiveExample src="/demos/react-todos.html" name="React todo list">

::: code-group

<<< ./examples/React.tsx [App.tsx]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

The [Next.js example](/frameworks/next) and [hooks tutorial](/tutorials/hooks) share this list.

To see the actual row, open <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a> and select **todos-react → Tables → todos**.

## Run it in your project {#start-with-one-form}

In your React + TypeScript project, install the package.

```bash
npm install web-sqlite-js
```

Copy the complete `App.tsx` and `todos.ts` from [the example](#todos) to `src/`. Keep `main.tsx` rendering `App`.

For the same layout, save <a href="/labs/todos.css" download="todos.css">todos.css</a> next to `src/main.tsx` and add `import "./todos.css";` to that file.

Follow the [Vite setup](/deployment#vite) to set the required headers and run `npx vite`. Open the URL Vite prints to try the app.

## Connect with SqlProvider {#provider}

In `App.tsx`, `SqlProvider` wraps `Tasks`. It opens `todos-react` when it mounts, applies the schema from `todos.ts` and closes the connection when it unmounts.

**Source walkthrough.** Keep the full form in place. The following excerpts explain the imports from `web-sqlite-js/react` and how the form uses them.

```tsx
export default function App() {
  return (
    <SqlProvider db="todos-react" releases={releases}>
      <Tasks />
    </SqlProvider>
  );
}
```

## Follow one click {#share-the-result}

Find `Tasks` in **App.tsx**. Checking a task calls `actions.toggle(task)`. In **todos.ts**, `changeSQL` builds the update that flips `done` from `0` to `1` if the ID and revision still match. After the update commits, `taskActions` refreshes both queries so the list shows the checkmark and the remaining count drops by one.

<!--@include: ./_react.txt-->

<!--@include: ./_rollback.txt-->

<span id="continue"></span>
