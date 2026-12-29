---
description: Build a Next.js todo app with SqlProvider from web-sqlite-js/react. Save tasks, refresh queries and verify a transaction in the browser.
---

# Next.js

Next.js can send the form before it knows which tasks you’ve saved. Put `SqlProvider` and the hooks from `web-sqlite-js/react` in a Client Component to read those tasks in the browser.

## Try the todo app {#todos}

Enter a new title and choose **Add**. Look beside **Latest**, then choose **Reload**. This example runs the React component and shares the React demo’s database.

<LiveExample src="/demos/react-todos.html" name="Next.js todo list">

::: code-group

<<< ./examples/React.tsx [page.tsx]

<<< ./examples/todos.ts [todos.ts]

:::

</LiveExample>

In [Web SQLite DevTools](/devtools), select **todos-react → Tables → todos**. The example keeps its rows on this site. Your own app will have a separate file on its origin.

## Run it in your project {#start-with-one-form}

```bash
npm install web-sqlite-js
```

[Set the App Router headers](/getting-started?setup=next#setup-http-headers) in `next.config.ts` or `next.config.mjs` and restart Next.js. To try route navigation, copy both files from [the example](#todos) to `app/tasks/` or `src/app/tasks/`.

## Connect with SqlProvider {#provider}

Keep `"use client"` at the top of `page.tsx`. Wrap `Tasks` in the provider and call the hooks inside `Tasks`.

```tsx
"use client";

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

Visit `/tasks` in your app and add an unused title such as `Collect keys`. Follow a link to another route, then come back. Look for `Collect keys` before you touch the form.

::: details Add navigation to a starter app
If your app has a home page at `/`, import `Link` from `"next/link"` in your root `layout.tsx`. Place `<Link href="/">Home</Link>` and `<Link href="/tasks">Tasks</Link>` beside `{children}` in the layout’s body.
:::

Now reload the page. The initial HTML and the first client render share the same loading state. After hydration the provider opens the file in this browser, applies the schema from `todos.ts` and lets the two queries read the saved task.

This page owns the connection. When the page unmounts, it closes. A new mount reopens the same file. If several routes need one connection, put the provider in a client wrapper in their shared layout.

::: details TypeScript can’t resolve the React entry
If TypeScript cannot resolve `web-sqlite-js/react`, set `compilerOptions.moduleResolution` to `"bundler"` in `tsconfig.json`.
:::

## What runs in the browser? {#share-the-result}

A Server Action can’t open the browser’s local file. Keep the reads and the submit handler inside the Client Component.

<!--@include: ./_react.txt-->

## Verify a rollback {#clean-up-and-verify}

Stay on this page and try `Boots, Map`. Use a fresh first title and a repeated second one. The error leaves the callback, rolling back the first insert. Choose **Refresh**. `Boots` should be missing, with `Camera` still beside **Latest**.

## Continue

[Save related rows in Next.js](/blog/next-relational). If your React version falls outside the [supported range](/frameworks/#adapters), use the [core API](/api/open-db) in the browser.
