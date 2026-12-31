---
description: Build a checklist in plain JavaScript with Vite. Save tasks, edit a title, keep checkmarks across reloads and undo a deletion.
prev:
  text: All frameworks
  link: /frameworks/
next:
  text: JavaScript · Build a checklist
  link: /tutorials/todos
---

# Vanilla JavaScript

Build a checklist with a form, a list and a little SQL. Vite bundles Web SQLite from npm. The browser stores the tasks locally, so you can close the tab and come back to them.

## Try the checklist {#todos}

Enter `Pack, find map` and press Enter. You’ve added one task, comma included. Choose **Edit**, rename it to `Pack the map` and press Enter. Check it off and choose **Reload**.

<LiveExample src="/labs/todos.html" name="JavaScript checklist">

::: code-group

<<< ../public/labs/todos.html#add{js} [Add one task]

<<< ../public/labs/todos.html [index.html]

<<< ../public/labs/todos.css [todos.css]

:::

</LiveExample>

Choose **Completed**. You should see `Pack the map` with a checkmark. Uncheck it, then choose **Active** to find it again.

Choose **Delete** next to `Pack the map`, then **Undo** to bring it back. **Undo** restores only the last deletion, whether it was one task or a group removed with **Clear completed**. The page keeps those tasks in memory, so use **Undo** before deleting again or reloading.

The **Add one task** tab shows why the comma stayed in the original title. The whole string was bound to one `?`.

The [task tutorial](/tutorials/todos) and the [HTML + CDN example](/frameworks/cdn#todos) share this checklist on this site. Use sample tasks. To see a saved row, open <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a> and select **tutorial-tasks → Tables → tasks**.

## Run it with Vite {#start-with-one-form}

Save <a href="/labs/todos.html" download="index.html">index.html</a> and <a href="/labs/todos.css" download="todos.css">todos.css</a> together in a folder where they won’t overwrite an existing page.

To run the files without Vite or npm, keep the [CDN import](/frameworks/cdn) and serve both files over HTTPS or localhost with [both isolation headers](/deployment#static-html). The browser needs access to jsDelivr.

For Vite, put both files in the root of a vanilla Vite project and install the library there.

```bash
npm install web-sqlite-js
```

In `index.html`, find `connect()` and replace the three lines starting with `const { default: openDB }` with this npm import.

```js
const { default: openDB } = await import("web-sqlite-js");
```

Follow the [Vite instructions](/deployment#vite) to set the headers and start the server with `npx vite`. Open the URL Vite prints and add a task. Tasks from this site won’t appear there because your localhost address has its own storage.

## openDB · Share the connection {#provider}

The first call to `run()` opens the database in `connect()`. The name identifies a file for this site in this browser.

```js
const db = await openDB("tutorial-tasks");
```

Once the table exists, `run()` keeps the connection for subsequent reads and writes. The page closes it on `pagehide` and reads the list again when the browser restores the page.

## db.query · Read the list {#query}

On startup and after a write, `run()` reads the tasks in ID order.

<<< ../public/labs/todos.html#read{js}

Each task has an ID, a title, a completion flag and a revision number. An empty table returns `[]`. The three filter buttons choose which rows to display from that same array.

### Count the remaining tasks {#first}

The page counts the active tasks in memory. To ask SQLite for the same number, try this after `render()` in `run()`.

```js
const [remaining] = await db.query(
  "SELECT COUNT(*) AS count FROM tasks WHERE done = 0",
);
console.log(remaining.count);
```

The aggregate returns a single row even when the table is empty. In that case the count is zero.

## db.exec · Save a checkmark {#exec}

Tick a task. The handler passes the row to `toggle`. Subtracting the saved flag from `1` turns `0` into `1` and back again.

<<< ../public/labs/todos.html#toggle{js}

Two tasks can have the same title. The ID picks the right row. The revision checks that you’re still looking at the same version of it. If another tab has edited or removed the task, SQLite updates zero rows. The app reloads the list and asks you to review the change.

## db.transaction · Save several tasks {#transaction}

Choose **Batch add**, enter one title per line and choose **Add tasks**. The form trims each title, skips blank lines and keeps commas inside each task.

<<< ../public/labs/todos.html#batch{js}

Each `tx.exec` uses a bound title. If any insert throws, the error leaves the callback and SQLite rolls back the whole batch. Try a [controlled rollback](/tutorials/todos#rollback) in a local copy.
