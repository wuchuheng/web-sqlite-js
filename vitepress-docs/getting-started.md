---
pageClass: quick-start
outline: 2
description: Save a contact with SQLite in a JavaScript app. Reload the page without inserting anything and read the contact back from this browser.
---

# Quick Start {#getting-started}

Web SQLite lets a JavaScript app save data in the browser and query it with SQL. You’ll save Alice’s email, reload the page and read it back without writing it again.

This guide uses Vite. Already using [a framework](/frameworks/)? Start with its example. For a single HTML file, try [the CDN guide](/frameworks/cdn).

## 1. Install Web SQLite {#quick-start}

<span id="option-a-npm-bundler"></span><span id="option-b-cdn-script-tag-no-build-step"></span>

The package includes SQLite and the worker that runs your SQL. If you already have a Vite project, run this in its root folder.

```bash
npm install web-sqlite-js
```

::: details Starting with an empty folder?
With Node.js and npm installed, run these commands in the empty folder to set up Vite and install Web SQLite.

```bash
npm init -y
npm install -D vite
npm install web-sqlite-js
```

Create `index.html` with this line, then create the empty file `src/main.js`.

```html
<script type="module" src="/src/main.js"></script>
```

:::

## 2. Set two HTTP headers {#setup-http-headers}

The page and the SQLite worker share memory. The browser allows this when the server sends two headers.

Create `vite.config.mjs` next to `package.json`. If you already have a Vite config, add the headers there and keep your existing plugins.

<!--@include: ./.vitepress/ViteHeaders.md-->

<span id="verify"></span>

Start or restart Vite with `npx vite`. Open the localhost URL it prints and type `window.crossOriginIsolated` in the browser console.

**You should see `true`.** If you see `false`, [check the page’s response headers](/deployment#verify) before continuing.

## 3. Save a contact and read it back {#usage}

<span id="basic-usage"></span>

Add this code to `src/main.js` or the entry file your page loads. `openDB` opens the `quick-start` database, creating it if needed. The two `exec` calls create the `users` table if it’s missing and try to add Alice. The query looks up the contact with ID `1`.

<!--@include: ./.vitepress/FirstQuery.md-->

<span id="result"></span>

Save the file. If Vite doesn’t reload the page automatically, reload it yourself. With a new database, the browser console shows one row.

<!--@include: ./.vitepress/ExpectedOutput.md-->

If ID `1` already exists, `INSERT OR IGNORE` leaves that row unchanged. You’ll see the stored contact, even if the email differs from the one above.

### Did the browser keep the row?

So far, the page tries to insert Alice every time it loads. That means it could recreate a missing row before you query it.

**Remove both `db.exec` calls** and leave the rest of the code in place. Save the file and let Vite reload the page, or reload the same URL yourself. The console should show the same row and email as before.

If the row is missing, [check the site address and database name](/troubleshooting#missing-data).

### Where next? {#next-steps}

Keep `quick-start` for the next few examples. [Open the address book from two parts of your app](/opening), then [change Alice’s email](/essentials#execute).

<div class="framework-links">

[React](/frameworks/react)
[Vue 3](/frameworks/vue)
[Angular](/frameworks/angular)
[SolidJS](/frameworks/solid)
[Svelte](/frameworks/svelte)
[Next.js](/frameworks/next)
[Nuxt](/frameworks/nuxt)
[Vanilla JavaScript](/frameworks/vanilla)
[HTML + CDN](/frameworks/cdn)

</div>

<span id="try-it"></span><span id="transactions"></span><span id="debug-mode"></span><span id="logging"></span><span id="subscribe-to-log-events"></span><span id="filter-by-log-level"></span>
