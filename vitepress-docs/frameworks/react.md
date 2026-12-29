---
description: Build a React todo app with SqlProvider from web-sqlite-js/react. Save tasks, refresh queries and verify a transaction in the browser.
---

# React

A single click on **Add** puts a task in two places. In this React app, `SqlProvider` from `web-sqlite-js/react` lets the form and both queries share one connection.

## Try the todo app {#todos}

Enter one unused title, such as `Pack water`. Choose **Add** once. Find the title in the list and beside **Latest**, then choose **Refresh**. How many copies are in the list?

<LiveExample src="/demos/react-todos.html" name="React todo list">

::: code-group

<<< ./examples/React.tsx [App.tsx]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

There should be just one. To see the actual row, open [Web SQLite DevTools](/devtools) and select **todos-react → Tables → todos**.

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

For a React + TypeScript project, [configure Vite](/getting-started?setup=react#setup-http-headers) and copy both files from [the example](#todos) to `src/`. Keep your existing `main.tsx` rendering `App`.

## Connect with SqlProvider {#provider}

In `App.tsx`, put `Tasks` inside the provider. It opens `todos-react` when it mounts, applies the schema from `todos.ts` and closes the connection when it unmounts.

```tsx
import { SqlProvider } from "web-sqlite-js/react";
import { releases } from "./todos";

export default function App() {
  return (
    <SqlProvider db="todos-react" releases={releases}>
      <Tasks />
    </SqlProvider>
  );
}
```

Declare the hooks at the top of `Tasks` so they can read the provider’s context.

## Follow one click {#share-the-result}

The form needs one write and two reads. Follow the title from the submit event to the two places React displays it.

<!--@include: ./_react.txt-->

## Verify a rollback {#clean-up-and-verify}

Enter `Boots, Map`, using a new first title and a second one you just saved. Let the duplicate error leave the transaction callback so SQLite can undo the first insert. Choose **Refresh**. `Boots` should be absent and **Latest** should still show `Camera`.

Choose **Reload**. The provider reopens the file and both hooks read your saved tasks without another submission.

## Continue

[Save a notebook and its first note together](/blog/react-relational). If your React version falls outside the [supported range](/frameworks/#adapters), use the [core API](/api/open-db) for manual connection management.
