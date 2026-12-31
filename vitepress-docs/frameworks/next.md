---
description: Build a Next.js todo app with SqlProvider from web-sqlite-js/react. Save and reopen browser tasks through a Client Component.
prev:
  text: All frameworks
  link: /frameworks/
next:
  text: Next.js · Build a notes app
  link: /blog/next-sqlite
---

# Next.js

Next.js can render a form on the server. Your tasks live in the browser, so a Client Component opens SQLite and fills the list when the page loads.

## Try the todo app {#todos}

Enter `Collect keys`, choose **Add** and check the task. Choose **Reload**, then **Completed**. You should still see `Collect keys` with its checkmark.

This example runs the React component and shares the [React demo’s list](/frameworks/react). The **page.tsx** and **todos.ts** tabs below the demo contain the two files for your Next.js project. If the code is cut off, choose **Show full source**.

<LiveExample src="/demos/react-todos.html" name="Next.js todo list">

::: code-group

<<< ./examples/React.tsx [page.tsx]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

In <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>, select **todos-react → Tables → todos**. The example keeps its rows on this site. Your own app will have a separate file on its origin.

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

1. [Set the App Router headers](/deployment#nextjs) in `next.config.ts` or `next.config.mjs`.
2. Copy `page.tsx` and `todos.ts` from [the example](#todos) to `app/tasks/` or `src/app/tasks/`.
3. Restart Next.js and open `/tasks`.

For the same layout, save <a href="/labs/todos.css" download="todos.css">todos.css</a> next to `page.tsx` and add `import "./todos.css";` after its `"use client";` directive.

::: details TypeScript can’t resolve the React entry
If TypeScript cannot resolve `web-sqlite-js/react`, set `compilerOptions.moduleResolution` to `"bundler"` in `tsconfig.json`.
:::

## Connect with SqlProvider {#provider}

Keep `"use client"` at the top of `page.tsx`. The provider wraps `Tasks` so its hooks can share the connection.

Keep the full form in place. The excerpts below show how it uses `SqlProvider` and the hooks from `web-sqlite-js/react`.

```tsx
export default function App() {
  return (
    <SqlProvider db="todos-react" releases={releases}>
      <Tasks />
    </SqlProvider>
  );
}
```

On `/tasks` in your app, add `Collect keys` and check it off. Reload the page.

Next.js sends the initial loading state. Once React takes over in the browser, the provider opens `todos-react` and applies any pending migrations from `todos.ts`. The list shows the checked task, and the remaining count includes only unchecked tasks.

To test navigation, follow a link to another route and return to `/tasks`. The checkmark should still be there.

::: details Add navigation to a starter app
If your app has a home page at `/`, import `Link` from `"next/link"` in your root `layout.tsx`. Place `<Link href="/">Home</Link>` and `<Link href="/tasks">Tasks</Link>` beside `{children}` in the layout’s body.
:::

When the page unmounts, its provider closes the connection. The saved tasks stay in the file, which the provider reopens when the page mounts again. To keep one connection open across several routes, move the provider into a client wrapper in their shared layout.

## What runs in the browser? {#share-the-result}

Keep both reads and the submit handler in the Client Component. A Server Action has no access to the file in the browser.

<!--@include: ./_react.txt-->

<!--@include: ./_rollback.txt-->

<span id="continue"></span>
