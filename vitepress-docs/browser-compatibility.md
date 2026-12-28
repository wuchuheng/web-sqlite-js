---
description: Check whether your browser and site support SQLite WebAssembly, Web Workers, OPFS and SharedArrayBuffer before opening a database.
---

# Browser compatibility

Check the browser **on the page that will run SQLite**. A browser can open the demo here and still fail on your own site if the host sends different headers. Run this in the browser console.

```js
console.table({
  secureContext: window.isSecureContext,
  isolated: window.crossOriginIsolated,
  sharedMemory: typeof SharedArrayBuffer === "function",
  atomics: typeof Atomics === "object",
  storage: typeof navigator.storage?.getDirectory === "function",
  gzip: typeof DecompressionStream === "function",
  worker: typeof Worker === "function",
  wasm: typeof WebAssembly === "object",
});
```

Look for `true` on every line. These checks show which APIs the page can see. The worker still needs to open a real file.

| If this check fails           | What to do next                                                                               |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| `secureContext` or `isolated` | Check the URL and the [final HTML response](/deployment#verify).                              |
| `sharedMemory` or `atomics`   | Follow the [isolation checks](/troubleshooting#sharedarraybuffer).                            |
| `storage`                     | [Test access to the storage directory](/troubleshooting#storage).                             |
| `gzip`, `worker` or `wasm`    | Check the [required APIs](#required-web-apis) and try a current browser on the target device. |

If every check passes, [write a row](/getting-started#usage), then [read it back after a reload](/storage#check-persistence). Do this with the deployed build as well.

## Which browser should I use? {#minimum-browser-versions}

Test the current version of Chrome, Edge, Firefox or Safari on the devices you support. A version number alone cannot confirm availability. Browser policies can restrict storage, and your app's build determines the worker format. Include your actual production bundle in the test, especially if it loads [module workers](https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker).

The [Playground](/#practice) and [Quick Start](/getting-started#usage) use `web-sqlite-js@2.6.1`. On the practice page, insert a row, reload and check that the row is still there. To confirm which library and SQLite versions ran, open the console on that page.

```js
console.table(await window.sqlite["local-demo"].devTool.getInfo());
```

We tested `2.6.1` locally with Playwright on Linux. Chromium 143 and Firefox 144 both reopened a development copy after a reload and rolled back to the previous release. In each browser, [`db.download()`](/api#db-download) saved the same bytes as [`db.export()`](/api#db-export). Both downloads contained the expected rows and passed SQLite’s `PRAGMA integrity_check`.

In our Playwright WebKit 26.0 environment, `crossOriginIsolated` was true but `navigator.storage.getDirectory` was missing. Check [file access](/troubleshooting#storage) on your target device even if the isolation checks pass.

## SharedArrayBuffer and page requirements {#important-security-requirements}

### 1. HTTPS environment

Use HTTPS in production or `http://localhost` for development. Check `window.isSecureContext` on the page where your code runs. A phone accessing a development server over plain HTTP at a LAN address may fail this check.

### 2. COOP/COEP headers

The library uses shared memory for storage operations. Configure the server to return these headers with the HTML page.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

[Configure the headers](/getting-started#setup-http-headers) and check [`window.crossOriginIsolated`](https://developer.mozilla.org/en-US/docs/Web/API/Window/crossOriginIsolated). If isolation remains off, [diagnose the response](/troubleshooting#sharedarraybuffer).

### 3. Access to local files

The browser must grant access to the [origin private file system (OPFS)](/storage). The library uses [synchronous file handles](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemFileHandle/createSyncAccessHandle) inside a dedicated worker. Testing for `createSyncAccessHandle` in the page's console can give a misleading result because the method is only available inside those workers.

## Required Web APIs

| Capability                                                                                                                        | Use in the library                                     |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| WebAssembly and [DecompressionStream](https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream)                       | Unpack the bundled gzip data and run SQLite            |
| Web Workers                                                                                                                       | Run SQLite separately from the page                    |
| SharedArrayBuffer and Atomics                                                                                                     | Coordinate operations between workers                  |
| OPFS and [synchronous file handles](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemFileHandle/createSyncAccessHandle) | Read and write database files in a dedicated worker    |
| Web Crypto and writable file streams                                                                                              | Compare migration history and copy versioned databases |

### If your app uses migrations

Run this additional check in the same page. Both entries should be `true`.

```js
console.table({
  digest: typeof globalThis.crypto?.subtle?.digest === "function",
  copyFile:
    typeof globalThis.FileSystemFileHandle?.prototype.createWritable ===
    "function",
});
```

Then [upgrade a sample table](/releases#usage) on the target device. A successful query on an existing database only exercises part of the upgrade process.
