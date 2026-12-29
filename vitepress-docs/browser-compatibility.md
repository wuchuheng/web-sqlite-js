---
description: Check whether your browser and site support SQLite WebAssembly, Web Workers, OPFS and SharedArrayBuffer before opening a database.
---

# Browser compatibility

Can someone save a note on their phone and see it after a reload? The quickest way to find out is to [try it on your site](/getting-started#usage). The same browser can pass here and fail on another site if its server sends different headers.

If the database won’t open, run this in your app’s browser console.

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

Page isolation and file access are separate checks. If `isolated` is `true` but `storage` is `false`, start with the browser’s storage settings.

If every check passes, [write a row](/getting-started#usage) and [read it back after a reload](/storage#check-persistence). Repeat this in production.

## Which browser should I use? {#minimum-browser-versions}

Try the current Chrome, Edge, Firefox or Safari on the devices you support. Browser policies can restrict storage. Test your deployed app so the browser loads the same worker code your users will run, especially if you bundle [module workers](https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker).

::: details Which browsers passed the example checks?

On Linux with Playwright and Web SQLite 2.7.0, Chromium 143 and Firefox 144 both reopened a development copy after a reload and rolled back to the previous release. In each browser, [`db.download()`](/api/download) and [`db.export()`](/api/export) produced identical bytes. The files contained the expected rows and passed SQLite’s `PRAGMA integrity_check`.

In the same test, Playwright WebKit 26.0 reported `isolated: true` but lacked `navigator.storage.getDirectory`. Test Safari on the device you plan to support.

To see which library and SQLite versions the [Playground](/#practice) is running, open the console on that page.

```js
console.table(await window.sqlite["local-demo"].devTool.getInfo());
```

:::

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
