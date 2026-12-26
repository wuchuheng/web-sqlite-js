# Quick Start {#getting-started}

Run SQLite in your browser and read a saved row after a reload. Your app needs a web server to deliver the page. SQLite runs locally, so there is no database server to set up.

## Try it without installing anything {#try-it}

Open the [Playground](/#playground), choose **Insert** and click **Run SQL**. Find the new row in the table, note its ID and reload the page. You should see the same row again.

Prefer plain HTML? <a href="/examples/cdn.html" target="_blank" rel="noopener">Open the CDN example</a> to see a saved note. Both demos use local test databases on this site. Your own app will have separate storage.

## 1. Install the library {#quick-start}

<span id="option-a-npm-bundler"></span>

Use a [compatible browser](/browser-compatibility) and a vanilla JavaScript project in Vite.

::: details Need a new project?
With Node.js and npm installed, run these commands in a terminal. If Vite offers to start the server, decline for now so you can configure it first.

```bash
npm create vite@latest sqlite-demo -- --template vanilla
cd sqlite-demo
```

See [Vite's setup guide](https://vite.dev/guide/) for supported Node.js versions.
:::

In the project directory, run the command for your package manager.

::: code-group

```bash [npm]
npm install web-sqlite-js
```

```bash [pnpm]
pnpm add web-sqlite-js
```

```bash [yarn]
yarn add web-sqlite-js
```

```bash [bun]
bun add web-sqlite-js
```

```bash [deno]
deno add npm:web-sqlite-js
```

:::

<span id="option-b-cdn-script-tag-no-build-step"></span>

::: details Using a CDN instead of Vite?
Skip the package install. Copy the JavaScript from step 4 into a `<script type="module">` tag and replace its import line with this one.

```js
import openDB from "https://cdn.jsdelivr.net/npm/web-sqlite-js@2.3.0/dist/index.js";
```

Serve the HTML on localhost or HTTPS with [both response headers](/deployment). Then check the page in step 3. Opening a file directly from disk skips the server configuration.
:::

## 2. Configure HTTP headers {#setup-http-headers}

The library uses shared memory (`SharedArrayBuffer`) to coordinate database access. The browser enables it when the page is cross-origin isolated. Configure the server that returns your HTML to send these two headers.

For **Vite**, create `vite.config.js` beside `package.json`. If you already have a config, keep your plugins and merge the two header settings into it.

<!--@include: ./.vitepress/ViteHeaders.md-->

For production or another server, follow [Next.js](/deployment#nextjs), [Cloudflare](/deployment#cloudflare), [Nginx](/deployment#nginx), [Express](/deployment#express) or [Webpack](/deployment#webpack).

## 3. Verify your browser {#verify}

Start or restart Vite with `npm run dev`. Open the localhost URL it prints. In **your app's browser tab**, open DevTools → Console and run this check.

```js
window.crossOriginIsolated;
```

Continue when the result is **`true`**. If it is `false`, [check the response headers and origin](/troubleshooting#sharedarraybuffer).

## 4. Run your first query {#usage}

<span id="basic-usage"></span>

Replace the contents of the JavaScript module loaded by `index.html` (usually `src/main.js`) with this code. Save the file. The app prints to the browser console, so a blank page is expected.

<!--@include: ./.vitepress/theme/components/home-demo/FirstQuery.md-->

- `openDB` opens a connection named `db` to the **quick-start** database, creating the database on the first run.
- `db.exec` creates the `users` table, then inserts Alice. Each `?` takes the next value from the array.
- `db.query` reads rows. Here `[1]` selects Alice by ID.
- `finally` closes the connection even if a statement fails. The database files stay in the browser.

![A connection opens, runs SQL, closes and reopens the same stored database](/diagrams/lifecycle.svg)

## 5. Check the result and reopen {#result}

Look for this array in the console.

```json
[{ "id": 1, "username": "Alice", "email": "alice@example.com" }]
```

Reload the page. The primary key and `INSERT OR IGNORE` prevent a duplicate. To prove the row was saved, remove both `db.exec` calls and reload again. The query still returns Alice because it reopens the same database. See the [read-only version](/storage#check-persistence) if you want to copy it.

## Next steps

- [Create, read, update and delete a row](/essentials)
- <span id="transactions"></span>[Keep two changes together with a transaction](/transactions)
- <span id="debug-mode"></span>[Debug SQL in the console](/debugging)
- <span id="logging"></span><span id="subscribe-to-log-events"></span>[Subscribe to log events](/debugging#subscribe-to-log-events) or <span id="filter-by-log-level"></span>[filter by level](/debugging#filter-by-log-level)
- [Inspect an open database in DevTools](/devtools)
