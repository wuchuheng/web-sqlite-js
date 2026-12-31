---
description: Inspect a Chrome extension’s offscreen database with the Web SQLite DevTools SDK in a development build.
prev: false
next: false
---

# DevTools for Chrome extensions

Does your Chrome extension open SQLite in an offscreen document? The [DevTools SDK](https://www.npmjs.com/package/web-sqlite-js-devtools) adds a **SQLite** panel to that document’s inspector. For a regular web page, [install the standalone extension](/devtools).

## Inspect an offscreen document {#offscreen}

Include the SDK in your **development build only**. The panel uses your extension’s existing connection. Queries and writes affect the running extension, so use a test profile and sample data.

Choose the [template](#use-the-template) for a working example, or [add the SDK to your project](#add-the-sdk-to-a-vite-and-crxjs-project).

## Use the template

The [Chrome extension template](https://github.com/wuchuheng/lazy-chrome-extension-template) already includes the panel. In the template directory, run `pnpm install --frozen-lockfile`.

1. Run `npm run build`. For hot updates, run `npm run dev` and keep Vite running.
2. At `chrome://extensions`, enable **Developer mode**. Choose **Load unpacked** and select `dist/`.
3. Open the extension’s details and inspect `src/offscreen/index.html`. Select **SQLite → db → logs**.

If you reload the extension, reopen the offscreen inspector.

For distribution, use `npm run build:release`. The template writes `dist-release/` and a ZIP in `release/` without the debugging SDK.

## Add the SDK to a Vite and CRXJS project {#add-the-sdk-to-a-vite-and-crxjs-project}

In an extension that already opens Web SQLite in an offscreen document, install the SDK as a development dependency.

```sh
npm install -D web-sqlite-js-devtools
```

In `vite.config.ts`, place the plugin after CRXJS. Set `offscreen` to the emitted HTML path relative to the extension root. Keep your project’s manifest import and existing plugins.

```ts
import { crx } from "@crxjs/vite-plugin";
import { defineConfig } from "vite";
import { webSqliteDevTools } from "web-sqlite-js-devtools/vite";
import manifest from "./manifest.config";

export default defineConfig({
  plugins: [
    crx({ manifest }),
    webSqliteDevTools({
      offscreen: "src/offscreen/index.html",
    }),
  ],
});
```

The plugin runs during a development build. Running a plain Vite server skips that build step.

1. Run `npx vite build --mode development --outDir dist-debug`.
2. At `chrome://extensions`, enable **Developer mode**. Choose **Load unpacked** and select `dist-debug/`.
3. Open the extension’s details and inspect the configured offscreen document. Once your app opens the database, choose **SQLite** and look for its name.

Keep the debug directory separate and distribute only the production build.

## For extension contributors

Working on Web SQLite DevTools itself? Follow the [extension repository instructions](https://github.com/wuchuheng/web-sqlite-js-devtools#readme). Enable one copy at a time. The launcher uses `build/` and the Vite development server writes to `build-dev/`.

Run `./start-chromuim.sh` from the DevTools checkout to open the Playground in Chromium. If Chromium reuses an existing process for the profile, reload the extension in `chrome://extensions`, then close and reopen DevTools.

Opening **SQLite** tries to restore a missing page connection once. If the database is still missing, [check site access and reload the inspected page](/devtools/troubleshooting).
