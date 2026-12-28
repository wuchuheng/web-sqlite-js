<h1 align="center">Web SQLite</h1>

<p align="center">
  <a href="https://web-sqlite-js.wuchuheng.com" target="_blank">
    <img src="vitepress-docs/public/web-sqlite-js.gif" alt="Running SQL in the Web SQLite browser playground" width="80%" style="border-radius: 10px;" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/wuchuheng/web-sqlite-js/actions/workflows/test.yml" target="_blank">
    <img src="https://github.com/wuchuheng/web-sqlite-js/actions/workflows/test.yml/badge.svg" alt="Test" />
  </a>
  <a href="https://www.npmjs.com/package/web-sqlite-js" target="_blank">
    <img src="https://img.shields.io/npm/v/web-sqlite-js.svg" alt="NPM Version" />
  </a>
  <a href="https://github.com/wuchuheng/web-sqlite-js/blob/main/LICENSE" target="_blank">
    <img src="https://img.shields.io/badge/license-MITNC--1.0-blue.svg" alt="MIT + NO CLAUDE (MITNC-1.0)" />
  </a>
  <a href="https://bundlephobia.com/package/web-sqlite-js" target="_blank">
    <img src="https://img.shields.io/bundlephobia/minzip/web-sqlite-js.svg" alt="Bundle Size" />
  </a>
  <a href="https://github.com/wuchuheng/web-sqlite-js/pulls" target="_blank">
    <img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg" alt="PRs Welcome" />
  </a>
</p>

Web SQLite (`web-sqlite-js`) is a JavaScript and TypeScript library for running SQLite in the browser without a database server. A Web Worker executes SQL using WebAssembly. The Origin Private File System (OPFS) keeps your database across reloads on the same origin in the same browser profile. Clearing site data can remove it.

[Try the playground](https://web-sqlite-js.wuchuheng.com/#playground) · [Quick Start](https://web-sqlite-js.wuchuheng.com/getting-started) · [API reference](https://web-sqlite-js.wuchuheng.com/api) · [Troubleshooting](https://web-sqlite-js.wuchuheng.com/troubleshooting)

## Table of contents

- [Quick start](#quick-start)
- [Setup HTTP headers](#setup-http-headers)
- [Usage](#usage)
- [Transactions](#transactions)
- [Schema Migrations](#schema-migrations)
- [Debug mode](#debug-mode)
- [Inspect an open database](#inspect-an-open-database)
- [Structured Logging](#structured-logging)

## Features

- **Persistent Storage**: Uses OPFS for high-performance, persistent file storage.
- **Non-Blocking**: Runs in a Web Worker, keeping your UI responsive.
- **Concurrency Safe**: Built-in mutex ensures safe, sequential execution of commands.
- **Type-Safe**: Written in TypeScript with full type definitions.
- **Transactions**: Supports atomic transactions with automatic rollback on error.
- **Schema Migrations**: Built-in versioning system for database schema changes.
- **Two-Tier Validation** (v2.2.0): Distinguishes between whitespace-only changes and actual SQL changes.
- **Enhanced Error Messages** (v2.2.0): SQL diffs and truncation for better debugging.
- **Structured Logging**: Subscribe to SQL execution logs via `onLog()`.

## Quick start

The Playground and these examples use **2.6.0**. If you are upgrading from 2.3.x or 2.4.0-beta.0, [back up the old database directory](#release-and-development-versions) before switching.

Install the library in a browser app with a bundler.

```bash
npm install web-sqlite-js
```

For plain HTML, use the [CDN example](https://web-sqlite-js.wuchuheng.com/examples/cdn.html) or put the [usage example](#usage) in a module script and replace its import with this one.

```js
import openDB from "https://cdn.jsdelivr.net/npm/web-sqlite-js@2.6.0/dist/index.js";
```

Both approaches require a secure context (HTTPS or localhost) and the following response headers.

## Setup http headers

Send both headers on the HTML page to enable cross-origin isolation.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Choose the server that delivers your page in the [deployment guide](https://web-sqlite-js.wuchuheng.com/deployment).

- [Vite](https://web-sqlite-js.wuchuheng.com/deployment#vite) · [Next.js](https://web-sqlite-js.wuchuheng.com/deployment#nextjs) · [Webpack](https://web-sqlite-js.wuchuheng.com/deployment#webpack)
- [Cloudflare Workers Static Assets](https://web-sqlite-js.wuchuheng.com/deployment#cloudflare) · [Nginx](https://web-sqlite-js.wuchuheng.com/deployment#nginx) · [Express](https://web-sqlite-js.wuchuheng.com/deployment#express)

Restart or redeploy your server. In your app's browser console, check that `window.crossOriginIsolated` returns `true`. If it doesn't, [inspect the HTML response](https://web-sqlite-js.wuchuheng.com/deployment#verify).

## Usage

```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  await db.exec(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, username TEXT, email TEXT
  )`);

  await db.exec("INSERT OR IGNORE INTO users VALUES (?, ?, ?)", [
    1,
    "Alice",
    "alice@example.com",
  ]);
  const rows = await db.query("SELECT * FROM users WHERE id = ?", [1]);
  console.log(rows);
} finally {
  await db.close();
}
```

Expected output on each run in a fresh project, including after a reload:

```json
[{ "id": 1, "username": "Alice", "email": "alice@example.com" }]
```

## Export a SQLite file

Use `db.export(options?: { signal?: AbortSignal }): Promise<File>` when your app needs a snapshot of the active main database. It returns a browser `File` without opening a download prompt.

```js
import openDB from "web-sqlite-js";

const db = await openDB("notes");
try {
  await db.exec("CREATE TABLE IF NOT EXISTS notes(body TEXT)");
  const file = await db.export();
  console.log(file.name, file.type); // notes-0.0.0.sqlite3 application/vnd.sqlite3
} finally {
  await db.close();
}
```

Use `file.stream().pipeTo(writable)` for an existing writable stream. Read `file.arrayBuffer()` only if a complete in-memory copy fits. The name includes the migration number, for example `notes-1.2.0.sqlite3`. The MIME type is `application/vnd.sqlite3`. A never-written database can be empty.

- The connection queues the export with other operations. Call it after awaiting `db.transaction()`. Awaiting a second operation on the same connection inside a transaction callback would block that transaction. Finish any manual transaction first.
- A SQLite read lock protects the copy. Writers may wait while bytes are captured. Later writes, rollback and closing the connection leave the returned File unchanged. A closed handle, unsupported journal mode such as WAL or OFF, or failed read rejects the operation. Pass `{ signal: controller.signal }` to cancel. The copy checks the signal between chunks.
- The file contains only the current main database. Keep the metadata catalog, attached databases and historical files separately if needed. A physical copy can include free pages containing deleted data. Treat the whole file as sensitive.

## Download the current database

**New in 2.6.0.** Call `await db.download()` from a click handler to request a browser download of the same committed snapshot as `db.export()`. The suggested filename includes the migration version, for example `notes-1.2.0.sqlite3`.

```js
downloadButton.addEventListener("click", async () => {
  await db.download();
});
```

`db.download(options?: { signal?: AbortSignal }): Promise<void>` resolves after requesting the download. The browser controls the save location and may block the request. A resolved promise cannot confirm that a file reached disk. Pass `{ signal: controller.signal }` to cancel before dispatch. As with `db.export()`, wait for any transaction to finish first.

## Transactions

The callback commits on success. Throw inside it to roll back both changes.

```js
import openDB from "web-sqlite-js";

const db = await openDB("readme-transaction");
try {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT)",
  );
  await db.exec(
    "CREATE TABLE IF NOT EXISTS logs (user_id INTEGER PRIMARY KEY, action TEXT)",
  );
  await db.transaction(async (tx) => {
    await tx.exec("INSERT OR IGNORE INTO users VALUES (?, ?)", [1, "Charlie"]);
    await tx.exec("INSERT OR IGNORE INTO logs VALUES (?, ?)", [
      1,
      "User created",
    ]);
  });
  console.log(
    await db.query(
      "SELECT name, action FROM users JOIN logs ON users.id = logs.user_id",
    ),
  );
} finally {
  await db.close();
}
```

See [Testing rollback](https://web-sqlite-js.wuchuheng.com/transactions#rollback) for a failing transaction.

## Debug mode

Enable `debug` during development to see query timings and bound values. Keep sensitive data out of logs.

```js
import openDB from "web-sqlite-js";

const db = await openDB("debug-example", { debug: true });
try {
  await db.exec(
    "CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, body TEXT)",
  );
  await db.exec("INSERT OR IGNORE INTO notes VALUES (?, ?)", [1, "Hello"]);
  console.log(await db.query("SELECT * FROM notes WHERE id = ?", [1]));
} finally {
  await db.close();
}
```

[![Debug console output](vitepress-docs/assets/debug.png)](vitepress-docs/assets/debug.png)

## Schema Migrations

Manage database schema changes across releases using the built-in versioning system. Define releases with migration SQL and optional seed data.

### Basic Usage

```js
import openDB from "web-sqlite-js";

const db = await openDB("readme-migration", {
  releases: [
    {
      version: "1.0.0",
      migrationSQL: `
        CREATE TABLE users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT UNIQUE
        );
      `,
      seedSQL: `
        INSERT INTO users (name, email) VALUES
        ('Alice', 'alice@example.com'),
        ('Bob', 'bob@example.com');
      `,
    },
    {
      version: "1.1.0",
      migrationSQL: `
        ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'member';
      `,
    },
  ],
});

try {
  console.log(await db.query("SELECT name, role FROM users ORDER BY id"));
  // [{ name: "Alice", role: "member" }, { name: "Bob", role: "member" }]
} finally {
  await db.close();
}
```

### Two-Tier Validation (v2.2.0)

The library checks the recorded SQL for previous releases before applying a new one. It can accept formatting-only changes after normalization. If the SQL changes meaning, the database can fail to open. Restore the original SQL and put schema changes in a new version.

See [Database migrations](https://web-sqlite-js.wuchuheng.com/releases) for a worked example and rollback limits.

### Release and development versions

The app declares formal migrations in `openDB(name, { releases })`. Calling `db.devTool.release(config)` creates a **local development copy** and immediately switches the app to it. Both modes accept writes. The development copy stays active after reopening until you roll it back.

To ship the change, save your SQL and any test rows you need. Roll back to the latest formal release, close the connection and append the configuration to the app's release list. Rollback permanently deletes newer development copies. The app applies the migration again from the last formal release.

**Storage layout since 2.4.0-beta.1.** `openDB("notes")` starts with `notes/versions/0.0.0.sqlite3` and uses `notes/metadata.sqlite3` for history. The library reserves `0.0.0`. Use `0.0.1` or higher for your first migration. The old `notes.sqlite3/` directory remains separate. There is no automatic data transfer. Back up existing databases before switching.

### How It Works

1. **Version Tracking**: Each release has a semantic version (e.g., "1.0.0")
2. **Automatic Migration**: When opening a database, new releases are applied in order
3. **Hash Verification**: Stored hashes help detect edits to released SQL
4. **Two-Tier Validation**: Distinguishes whitespace-only changes from actual SQL changes
5. **OPFS Storage**: Each version is stored as a separate file (`1.0.0.sqlite3`, `1.1.0.sqlite3`)

### Best Practices

- **Use Semantic Versioning**: Follow `MAJOR.MINOR.PATCH` format
- **Idempotent Migrations**: Each migration should handle re-runs safely
- **Test Migrations**: Always test migrations on a clean database
- **Incremental Changes**: Keep migrations focused on single schema changes

## Inspect an open database

The console and [Chrome DevTools](https://web-sqlite-js.wuchuheng.com/devtools) can use the same live connection as your app. Open the [practice database](https://web-sqlite-js.wuchuheng.com/#practice), wait for the table to load and run this in the page console.

```js
console.log(Object.keys(window.sqlite));
const db = window.sqlite["local-demo"];
console.table(await db.query("SELECT * FROM users ORDER BY id"));
```

The key omits the final `.sqlite3`. Opening the same name twice in one window fails. Listen on `window` for `web-sqlite:ready`, `web-sqlite:opened` and `web-sqlite:closed`. Read [the current snapshot](https://web-sqlite-js.wuchuheng.com/api#window-sqlite) after subscribing so you also see connections opened earlier. Calling `close()` on one of these instances closes the app's connection.

### Inspect versions and run SQL

Try the [inspection API](https://web-sqlite-js.wuchuheng.com/api#db-devtool) in the practice database. Use the connection from the console example above to inspect the current migration and run a query.

```ts
console.log(await db.devTool.getInfo()); // Migration, library and SQLite versions
const result = await db.devTool.execute("SELECT 1 AS ok");
console.log(result.columns, result.rows); // ["ok"], [[1]]
```

Console writes change the active database. Use `db.devTool.previewSeed(sql)` to test seed SQL on a disposable in-memory copy.

For web pages, use the [Chrome DevTools extension](https://web-sqlite-js.wuchuheng.com/devtools). To inspect your own Chrome extension's offscreen document, [include the DevTools SDK in its development build](https://web-sqlite-js.wuchuheng.com/devtools#offscreen).

## Structured Logging

Register a callback with `db.onLog` and call the returned function to stop receiving events. Log levels include `debug` for SQL, `info` for lifecycle events and `error` for failures.

```js
import openDB from "web-sqlite-js";

const db = await openDB("logging-example");
const unsubscribe = db.onLog(({ level, data }) => console.log(level, data));
try {
  console.log(await db.query("SELECT 1 AS value"));
} finally {
  unsubscribe();
  await db.close();
}
```

Multiple subscribers can listen at once. Each receives its own unsubscribe function. See [Debugging and logging](https://web-sqlite-js.wuchuheng.com/debugging#logging).

## Deploy the documentation

From a fresh checkout, run `npm ci` and `npm run docs:build`.
The Playground and example checks use the exact npm version in `vitepress-docs/package.json`. The build checks that this README, Quick Start and the CDN sample use the same version. Verify the npm and CDN files before updating the pins together.

The build renders `vitepress-docs/diagrams/*.d2` with D2 v0.11.0 when available.
Commit edited sources and their generated SVGs in `vitepress-docs/public/diagrams`
together. Builds without D2 use those checked-in files.

Use `npm run docs:preview` to try the built site with both response headers.
Run `npm run docs:check` to test demo playback, practice data, navigation, search and the published code examples against the pinned npm package.
Install Chromium with `npx playwright install chromium` or point
`DIANZHI_SYSTEM_CHROMIUM` at a local Chromium executable.

### Cloudflare Workers Static Assets

1. Run `npx wrangler@4.155.0 login` and approve access in your browser.
2. Run `npm run docs:deploy:cloudflare -- --dry-run` to build the docs
   and CDN example and validate the upload locally.
3. Run `npm run docs:deploy:cloudflare` to publish. The shorter
   `npm run docs:deploy` runs the same script.

If Wrangler reports error 100117, an existing DNS record prevents Cloudflare
from attaching the custom domain. Back up the matching record and confirm the
old host can be retired before removing it. Only remove conflicting records for
`web-sqlite-js.wuchuheng.com`. Deploy again immediately. The site may be
unavailable during the switch. Restore the previous record if the switch fails
before the new domain is attached.

Run `curl -I https://web-sqlite-js.wuchuheng.com/` and check for
`Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp`. Open the site in a fresh browser
window and confirm `window.crossOriginIsolated` returns `true` in DevTools.

### GitHub Actions

Create a scoped token using Cloudflare's [Edit Cloudflare Workers template](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/).
Restrict it to the target account and the `wuchuheng.com` zone.
In GitHub, open **Settings → Secrets and variables → Actions** and add
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as repository secrets.

The **Deploy docs to Cloudflare** workflow runs on every push to `main`,
independently of the test workflow. To redeploy manually, select the workflow
in **Actions** and choose **Run workflow** on `main`.

### Self-hosted deployment

Copy `vitepress-docs/.env.example`
to `vitepress-docs/.env` if needed and configure SSH access. Verify
`REMOTE_PATH` points to a dedicated docs directory. The legacy script deletes
existing non-hidden files there before extracting the archive.
Run `npm run docs:deploy:self-hosted`. Configure both isolation headers on
your web server.

## License

The source and documentation in this repository use [MIT + NO CLAUDE (MITNC-1.0)](LICENSE). This source-available license includes restrictions on Anthropic and related parties. Third-party components retain their own licenses.

## Star History

<p align="left">
    <img src="https://api.star-history.com/svg?repos=wuchuheng/web-sqlite-js&type=date&legend=top-left" alt="Star History" width='50%'/>
</p>
