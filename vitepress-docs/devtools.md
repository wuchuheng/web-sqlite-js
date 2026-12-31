---
description: Install Web SQLite DevTools from the Chrome Web Store and check a row in the database your app has open.
next:
  text: Tables and frames
  link: /devtools/tables
---

<script setup>
import { chromeStore } from "./.vitepress/navigation";
</script>

# Web SQLite DevTools

Did your app save that row? Open the **SQLite** panel in Chrome DevTools to see the table the app is using.

<div class="devtools-actions">
  <a :href="chromeStore" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-chrome" aria-hidden="true"></i> Install from Chrome Web Store <span aria-hidden="true">↗</span></a>
  <a href="/#practice" target="_blank" rel="noopener noreferrer">Open Playground <span aria-hidden="true">↗</span></a>
</div>

## Inspect your first table {#load-the-chrome-extension}

1. In the Chrome Web Store, choose **Add to Chrome** and confirm the installation.
2. Choose **Open Playground** above, or reload your existing Playground tab after installing. Keep that tab open.
3. Open Chrome DevTools **in the Playground tab**. Select **SQLite → local-demo → Tables → users**.

On a fresh visit, you’ll see `foo` and `bar` in both the Playground and the panel. If you’ve saved a name before, look for it in the same table.

<span id="why-is-the-database-missing"></span>

[No database listed?](/devtools/troubleshooting) The panel shows connections that are open in the inspected tab.

## Check a saved row {#inspect-a-table}

In the Playground tab, open **Chrome DevTools → SQLite → local-demo → Tables → users**. If you’ve already saved a name, use that row for the check.

::: details Need a row of your own?
Save any SQL you want to keep. **Load sample INSERT** below the Playground editor replaces its text. Choose it, change `Sam` to a name you haven’t used and choose **Run SQL** once.
:::

Find your name in the `username` column. If you don’t see it yet, choose **Refresh rows** at the bottom left. Note the `id` in the same row. The example shows Sam with ID `3`. Your ID may differ.

![Sam appears below foo and bar in the users table of local-demo.](/web-sqlite-devtools.png)

Reload the Playground. The app opens a new connection to the same saved file. Select **SQLite → local-demo → Tables → users** again and check that your name still has the **same ID**.

## What would you like to check?

- <span id="examples"></span>[Find a tutorial’s database](/devtools/tables#examples) when several examples are open.
- <span id="review-a-change"></span>[Check a saved change](/devtools/tables#review-a-change) after writing from your app.
- <span id="run-a-query"></span><span id="inspect-the-query-and-its-log"></span>[Run a query and inspect the log](/devtools/query).
- <span id="work-with-large-results"></span>[Read a large result](/devtools/query#work-with-large-results) when the panel shows **Truncated**.
- <span id="version-tools"></span><span id="find-the-active-file"></span>[Read migration SQL and download a database file](/devtools/versions).
- <span id="inspect-the-live-connection"></span>[Check the connection in the console](/devtools/troubleshooting#inspect-the-live-connection) or <span id="panel-settings"></span>[find panel settings](/devtools/troubleshooting#panel-settings).

<span id="offscreen"></span><span id="use-the-template"></span><span id="add-the-sdk-to-a-vite-and-crxjs-project"></span><span id="for-extension-contributors"></span>

Building a Chrome extension? [Inspect its offscreen document with the SDK](/devtools/extensions).
