# Web SQLite

Run SQLite in a browser with one JavaScript module. A Web Worker runs SQL using WebAssembly. Your data stays in the browser's Origin Private File System (OPFS) across reloads on the same origin and browser profile. Clearing site data can remove it.

[Try the live database](https://web-sqlite-js.wuchuheng.com/#practice) · [Why Web SQLite?](https://web-sqlite-js.wuchuheng.com/why) · [Build a notes app](https://web-sqlite-js.wuchuheng.com/tutorials/notes) · [API reference](https://web-sqlite-js.wuchuheng.com/api)

## Quick start

**Upgrading from 2.3.x or 2.4.0-beta.0?** [Back up the old database directory](#release-and-development-versions) before switching. The new layout leaves the old files separate.

Serve your app over **HTTPS or localhost** with [both response headers](https://web-sqlite-js.wuchuheng.com/deployment) on its HTML page. Check that `window.crossOriginIsolated` is `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

```sh
npm install web-sqlite-js
```

Run this module in the browser. Pass values as parameters to keep user input separate from SQL.

```js
import openDB from "web-sqlite-js";

const db = await openDB("first-note");
try {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY, body TEXT)",
  );
  await db.exec("INSERT OR IGNORE INTO notes VALUES (?, ?)", [1, "High tide"]);
  console.log(await db.query("SELECT body FROM notes WHERE id = ?", [1]));
} finally {
  await db.close();
}
```

The first run prints `[{ "body": "High tide" }]`. To check persistence, remove the two `db.exec` calls and reload. The same row should appear without another insert. [Try this with your own unique note](https://web-sqlite-js.wuchuheng.com/blog/sqlite-after-reload).

For plain HTML, put the example inside `<script type="module">` and replace its import with the following line. The same headers apply. [Open the single-file example](https://web-sqlite-js.wuchuheng.com/examples/cdn.html).

```js
import openDB from "https://cdn.jsdelivr.net/npm/web-sqlite-js@2.7.0/dist/index.js";
```

## Framework adapters

The same package includes [optional framework adapters](https://web-sqlite-js.wuchuheng.com/frameworks/#adapters). Choose the entry for your app.

| Framework      | Import from             | Share a connection with |
| -------------- | ----------------------- | ----------------------- |
| React, Next.js | `web-sqlite-js/react`   | `SqlProvider`           |
| Vue 3, Nuxt    | `web-sqlite-js/vue`     | `createSql`             |
| SolidJS        | `web-sqlite-js/solid`   | `SqlProvider`           |
| Svelte         | `web-sqlite-js/svelte`  | `provideSql`            |
| Angular        | `web-sqlite-js/angular` | `provideSql`            |

Read with `useQuery` or `useFirst`, write with `useExec` or `useTransaction`, then call `refresh()` on the affected queries after commit. In Angular, use the corresponding methods on `inject(Sql)`.

## Build an application

- [Framework guides](https://web-sqlite-js.wuchuheng.com/frameworks/) cover React, Vue 3, Angular, SolidJS, Svelte, Next.js, Nuxt and native JavaScript.
- [Transactions](https://web-sqlite-js.wuchuheng.com/transactions) commit related edits together. Use `tx.exec` and `tx.query` inside the callback, then refresh your view after commit.
- [Schema migrations](https://web-sqlite-js.wuchuheng.com/releases) apply versioned SQL when a database opens. Append changes to the release history and preserve previous migration SQL.
- [Save a copy](https://web-sqlite-js.wuchuheng.com/tutorials/backup) with `db.export()` for a browser File or `db.download()` from a click handler. A snapshot covers the active main database only. Treat the file as sensitive because it can include deleted data in free pages.
- [Chrome DevTools](https://web-sqlite-js.wuchuheng.com/devtools) and [logging](https://web-sqlite-js.wuchuheng.com/debugging) help inspect SQL and results. Opening the same database twice in one window fails. Inspect the existing connection via [window.sqlite](https://web-sqlite-js.wuchuheng.com/api#window-sqlite).
- [Troubleshoot startup](https://web-sqlite-js.wuchuheng.com/troubleshooting) or [compare browser support](https://web-sqlite-js.wuchuheng.com/browser-compatibility).

[![Running queries in the browser playground](https://web-sqlite-js.wuchuheng.com/web-sqlite-js.gif)](https://web-sqlite-js.wuchuheng.com/#playground)

## Release and development versions

The app declares formal migrations in `openDB(name, { releases })`. Calling `db.devTool.release(config)` creates a **local development copy** and immediately switches the app to it. Both modes accept writes. The development copy stays active after reopening until you roll it back.

To ship the change, save your SQL and any test rows you need. Roll back to the latest formal release, close the connection and append the configuration to the app's release list. Rollback permanently deletes newer development copies. The app applies the migration again from the last formal release.

**Storage layout since 2.4.0-beta.1.** `openDB("notes")` starts with `notes/versions/0.0.0.sqlite3` and uses `notes/metadata.sqlite3` for history. The library reserves `0.0.0`. Use `0.0.1` or higher for your first migration. The old `notes.sqlite3/` directory remains separate. There is no automatic data transfer. Back up existing databases before switching.

## Contributing

Run `npm ci` and `npm test`. See the [build guide](agent-docs/06-implementation/01-build-and-run.md), [site deployment instructions](agent-docs/06-implementation/07-documentation-deployment.md) and [package checks](agent-docs/06-implementation/04-release-and-rollback.md).

## License

The source and documentation in this repository use [MIT + NO CLAUDE (MITNC-1.0)](LICENSE). This source-available license includes restrictions on Anthropic and related parties. Third-party components retain their own licenses.

## Star History

<p align="left">
    <img src="https://api.star-history.com/svg?repos=wuchuheng/web-sqlite-js&type=date&legend=top-left" alt="Star History" width='50%'/>
</p>
