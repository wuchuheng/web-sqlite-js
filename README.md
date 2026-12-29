# Web SQLite

`web-sqlite-js` is a JavaScript and TypeScript library that runs SQLite in the browser. Save a note, reload the page and read it back with SQL. You don’t need a database server.

<p align="center">
  <a href="https://web-sqlite-js.wuchuheng.com/#practice">
    <img src="https://web-sqlite-js.wuchuheng.com/web-sqlite-js.gif" alt="SQL edits update a table and its local SQLite file in the browser" width="480" />
    <br />
    Try SQL in your browser
  </a>
</p>

## What can you build?

Start with a [notes app](https://web-sqlite-js.wuchuheng.com/tutorials/notes). Later, add a table for notebooks. You can save a new notebook and its first note in [one transaction](https://web-sqlite-js.wuchuheng.com/transactions), then [join the two tables](https://web-sqlite-js.wuchuheng.com/blog/cdn-relational) to show each note beside its notebook.

The database is [local to one origin and browser profile](https://web-sqlite-js.wuchuheng.com/storage). It won’t sync across devices, and clearing site data can erase it.

## Quick start

Let’s save the note “High tide”. Install the package in your project.

```sh
npm install web-sqlite-js
```

Serve your app over **HTTPS or localhost**. [Set two response headers](https://web-sqlite-js.wuchuheng.com/getting-started#setup-http-headers) on the HTML page so the browser can share memory with the worker that runs SQLite.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Check that `window.crossOriginIsolated` is `true` in the browser console. Then put this code in your app’s client-side entry file. `openDB` opens or creates the local database, `exec` writes the note and `query` reads it back.

```js
import openDB from "web-sqlite-js";

const db = await openDB("first-note");
try {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY, body TEXT)",
  );
  await db.exec("INSERT OR IGNORE INTO notes VALUES (?, ?)", [1, "High tide"]);
  const rows = await db.query("SELECT body FROM notes WHERE id = ?", [1]);
  console.log(rows);
} finally {
  await db.close();
}
```

The console shows `[{ "body": "High tide" }]`. Did closing the connection erase the note? **Remove both `db.exec` calls and reload the page.** The same row comes back from the saved database.

<details>
<summary>Using plain HTML?</summary>

Keep the same headers. Put the example in a `<script type="module">` tag and replace the import with this one.

```js
import openDB from "https://cdn.jsdelivr.net/npm/web-sqlite-js@3.0.0/dist/index.js";
```

</details>

## Saving from a component

In [React](https://web-sqlite-js.wuchuheng.com/frameworks/react#exec), place this hook inside a component under `SqlProvider`. Call the returned function from the submit handler.

```tsx
const add = useExec<string>("INSERT INTO notes(body) VALUES (?)");

async function save(body: string) {
  await add(body);
}
```

Import `useExec` from `web-sqlite-js/react`, `web-sqlite-js/vue`, `web-sqlite-js/solid` or `web-sqlite-js/svelte`. See [how to bind a tuple or choose SQL at call time](https://web-sqlite-js.wuchuheng.com/frameworks/#typed-writes).

**Upgrading to 3.0** · Replace `write.exec([body])` with `await add(body)`. Read the connection state from `useDb()`, handle write errors in the submit handler and refresh affected queries after saving. In Vue, read `list.rows` and `latest.row` directly.

[Framework guides](https://web-sqlite-js.wuchuheng.com/frameworks/) · [API reference](https://web-sqlite-js.wuchuheng.com/api) · [Deployment](https://web-sqlite-js.wuchuheng.com/deployment) · [Compare storage options](https://web-sqlite-js.wuchuheng.com/why)

---

Upgrading? [Back up databases that use the old storage layout first.](https://web-sqlite-js.wuchuheng.com/releases#version-files)

[MIT + NO CLAUDE (MITNC-1.0)](LICENSE)
