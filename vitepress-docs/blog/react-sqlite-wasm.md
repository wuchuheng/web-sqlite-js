---
description: Build a React Todo app with Vite and SQLite WASM. Save tasks in the browser and inspect every insert, update and delete in Chrome DevTools.
---

# Using SQLite WASM in a React Web App: From Setup to Chrome DevTools

How much work does it take to give a React app a local SQLite database? For this Todo list, we’ll install one package, set two response headers in Vite and write ordinary SQL inside React hooks. The browser will keep the tasks when we close the tab.

Then we’ll use Chrome DevTools to answer a question the UI alone can’t settle. **If you click Add and the list stays empty, did SQLite save the task?**

![A React Todo list beside its live SQLite table. Buy milk is checked and has done 1. Call Sam is unchecked and has done 0.](/articles/react/overview.png)

<a href="/demos/react-simple-todos.html" target="_blank" rel="noopener">Try the app</a> · [Read the complete source](#complete-source) · <a href="/articles/react/my-todos.zip" download>Download the Vite project</a>

I maintain [web-sqlite-js](https://web-sqlite-js.wuchuheng.com/), the library used here. It packages the official SQLite WASM engine and its worker together. You can use the same setup in any React app that can serve the headers below.

## 1. Create a React project with Vite

With a recent Node.js LTS release and npm installed, open a terminal and run this command. It creates a React project with TypeScript and leaves installation for the next step.

```sh
npm create vite@9 my-todos -- --template react-ts --no-immediate
```

![Vite creates the my-todos folder using the react-ts template and prints the next commands.](/articles/react/vite.png)

## 2. Install web-sqlite-js

```sh
cd my-todos
npm install web-sqlite-js@3.0.1
```

![The terminal shows the working directory change and successful installation of web-sqlite-js 3.0.1.](/articles/react/install.png)

This also installs the dependencies in Vite’s generated `package.json`. The React hooks come with the package under `web-sqlite-js/react`.

The package supplies the worker code and Wasm binary. You don’t have to copy either into a public folder or configure a worker URL. On a cold load of the [single HTML example](https://web-sqlite-js.wuchuheng.com/examples/cdn.html), Chrome 146 reported **439 kB transferred in one request** for the [Brotli-compressed database module](https://cdn.jsdelivr.net/npm/web-sqlite-js@3.0.1/dist/index.js). React and application assets are separate.

## 3. Set the response headers in Vite

SQLite will store the database in the browser’s Origin Private File System (OPFS). The [SQLite OPFS implementation](https://sqlite.org/wasm/doc/trunk/persistence.md) used here needs shared memory to coordinate file access. These headers enable cross-origin isolation so the browser can provide it.

Replace `vite.config.ts` in the project root with this file.

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const headers = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
  plugins: [react()],
  server: { headers },
  preview: { headers },
});
```

Run `npm run dev` and open the localhost URL Vite prints. You should still see the starter page. Open **Chrome DevTools → Console** and enter `window.crossOriginIsolated`.

![The Chrome console returns true for window.crossOriginIsolated on the Vite starter page.](/articles/react/isolation.png)

**Look for `true` before continuing.** If you see `false`, restart Vite, reload the page and select the document request in **Network → Headers**. Check both values under **Response Headers**. When you deploy, [set the same headers on your HTTPS host](https://web-sqlite-js.wuchuheng.com/deployment#verify). Vite’s settings cover development and local preview.

## 4. Connect React to SQLite

A task has a title, an ID and a checkbox. React owns the text you’re typing. Once you click **Add**, SQLite owns the saved row. The worker runs SQL off the UI thread, and OPFS keeps the file on your device.

![React hooks send SQL and bound values to SQLite WASM in a worker. The worker accesses OPFS. DevTools inspects the connection through web-sqlite-js.](/articles/react/architecture.png)

The following excerpts show what connects those pieces. To run the app, copy the [complete App.tsx](#complete-source) into `src/App.tsx` and keep Vite’s `src/main.tsx`. To match the screenshots, replace `src/index.css` with [this stylesheet](https://web-sqlite-js.wuchuheng.com/labs/todos.css).

### Open one database for the list

```tsx
<SqlProvider db="my-todos" releases={releases}>
  <Tasks />
</SqlProvider>
```

`SqlProvider` opens `my-todos` and shares the connection with its children. The first entry in `releases` creates the `tasks` table on first use. A new task starts with `done = 0`. Checking it sets `done = 1`.

### Read and write with hooks

Inside `Tasks`, a SELECT provides the rows to render. The insert takes one title as a bound parameter.

```tsx
const list = useQuery<Task>("SELECT id, title, done FROM tasks ORDER BY id");
const add = useExec<string>("INSERT INTO tasks(title) VALUES (?)");
```

The important part of the submit handler is the order of operations. Here’s the short version of what the app’s shared `save` function does for a new task.

```tsx
await add(title.trim());
await list.refresh();
```

The first line writes to SQLite. The second reruns the SELECT so React can display the result. We’ll use that distinction to debug the first save.

On first launch, the app opens `my-todos`, creates a table named `tasks` and reads it. An empty list is the expected result.

![My tasks shows an Add a task input, an Add button and No tasks yet.](/articles/react/empty.png)

Keep the same URL and browser profile throughout. The demo and localhost have separate storage. Even changing the localhost port gives the app a different origin.

## 5. Add a task and find it in Chrome DevTools {#inspect-the-live-database-in-chrome}

Install <a href="https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh" target="_blank" rel="noopener">Web SQLite DevTools</a> and reload the app. Open Chrome DevTools and choose **SQLite**. If the panel is hidden, look under **»**. Select **my-todos → Tables → tasks**.

The extension inspects the connection that web-sqlite-js has open in the page. If the database is missing, check that the app has loaded and that the extension has access to the site.

### Why might a saved task be missing?

Try this short experiment in your local project before adding the first task. In `save`, temporarily comment out `await list.refresh()`. Save the file, reload the page and open **SQLite → Log**. Enter **Buy milk** and click **Add** once.

The input clears, but the app still says **No tasks yet**. Before pressing Add again, choose **Tables → tasks**. If necessary, choose **Refresh rows** in the panel.

![React shows No tasks yet while the live SQLite table already contains Buy milk.](/articles/react/missing.png)

**The row exists.** Look at **Log** and expand the INSERT. In this run its parameter was `Buy milk`. Above it there’s a count query marked `devTool`. That’s the inspector checking the table. The application’s own `SELECT id, title, done FROM tasks ORDER BY id` is missing after the insert.

![The log shows INSERT with Buy milk as its parameter. The following count query belongs to the inspector.](/articles/react/missing-log.png)

Restore the refresh in `save`.

```tsx
await write();
await list.refresh();
```

Reload once to read the row you already saved. **Don’t add it again.** If you skipped the experiment, add **Buy milk** now.

![Buy milk appears in the React app and in the tasks table with ID 1 and done set to 0.](/articles/react/insert.png)

On the left, the checkbox is empty. On the right, SQLite has filled in the ID and set `done` to its default value of `0`. If the grid stays empty, choose **Refresh rows**.

Now add **Call Sam** and reload the page. Both tasks should return without another click on **Add**.

![After a reload, Buy milk and Call Sam are both present and unchecked.](/articles/react/reload.png)

## 6. Watch a checkbox change a row

Select **my-todos** again if requested. Open **Log**, then check **Buy milk** in the app.

![Buy milk is crossed out. Call Sam is still open.](/articles/react/checked.png)

Expand the **UPDATE** entry in **Log**. This is the statement behind the checkbox.

```sql
UPDATE tasks SET done = 1 - done WHERE id = ?;
```

![The expanded UPDATE in the connection log shows parameter 1 and the SELECT that refreshed the list.](/articles/react/update.png)

Read the log from the bottom up. **Parameters [1]** means React passed task ID `1` for the placeholder. Your ID may differ. The UPDATE flips `done` from `0` to `1`. The SELECT above it is the list refresh. Entries marked **devTool** come from the inspector itself.

Switch back to **Tables → tasks**. The two checkboxes now have different values in SQLite.

![Buy milk has done 1. Call Sam has done 0.](/articles/react/rows.png)

## 7. Test a filter without editing React

Suppose you want to show only unfinished tasks. Open **Query**, replace the editor contents with this SQL and choose **Run SQL**.

```sql
SELECT id, title
FROM tasks
WHERE done = 0
ORDER BY id;
```

![The Query panel returns a single unfinished task, Call Sam.](/articles/react/query.png)

Only **Call Sam** comes back. The app still shows both tasks because its own SELECT asks for every row. You’ve tested a potential filter on the actual data without changing the component. The editor uses the live connection, so writes here can change the app’s data.

## 8. Delete one task and reopen the app

Go back to **Log**. Click **Delete** beside **Call Sam** and expand the DELETE entry. Compare its parameter with the ID from the query you just ran.

![The DELETE statement binds task ID 2. Only the completed Buy milk task remains in React.](/articles/react/delete.png)

Before you close the tab, open **SQLite → OPFS → versions**. The file marked **Current** holds your tasks. Here it’s `1.0.0.sqlite3`.

![The OPFS panel identifies the current SQLite file under my-todos and the separate metadata file.](/articles/react/files.png)

Keep Vite running. Close the tab and open the **same URL** in a new tab in the same browser profile. Open **SQLite → my-todos → Tables → tasks** again.

![After reopening the app, the checkbox is still checked and SQLite contains one row, Buy milk with done 1.](/articles/react/reopened.png)

**Buy milk** is still checked. **Call Sam** is still gone. The new React component read the state of both actions from the same file.

The same two checks work in a larger app. **Tables** shows what SQLite kept. **Log** shows whether your component asked for it again.

The list lives in this browser profile on this origin. Clearing site data can remove it. For data you need to keep, plan a [backup](https://web-sqlite-js.wuchuheng.com/backup).

## Complete source

The example uses one React component file. Copy **App.tsx** below, then [return to the first save](#inspect-the-live-database-in-chrome). If you downloaded the project, run `npm ci` and `npm run dev` in the folder that contains `package.json`.

<LiveExample src="/demos/react-simple-todos.html" name="React SQLite Todo app">

::: code-group

<<< ./examples/Todo.tsx [App.tsx]

:::

</LiveExample>

_Tested with Chrome for Testing 146, SQLite 3.55.0, web-sqlite-js 3.0.1 and the Web SQLite DevTools 2.0.6 package downloaded from the Chrome Web Store. AI assisted with drafting and testing._
