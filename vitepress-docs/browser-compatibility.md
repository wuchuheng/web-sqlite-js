---
description: Check whether your browser and site support SQLite WebAssembly, Web Workers, OPFS and SharedArrayBuffer before opening a database.
---

# Browser compatibility

Can someone save a contact on their phone and see it after reloading? [Save Alice’s contact](/getting-started#usage) once on that device. Reload the same URL with the [read-only example](/storage#check-persistence). Alice should still appear in the console. Repeat this on your deployed site because the server controls the page’s response headers.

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

Look for `true` on every line. These checks show which APIs the page can see.

| If this check fails           | What to do next                                                                               |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| `secureContext` or `isolated` | Check the URL and the [final HTML response](/deployment#verify).                              |
| `sharedMemory` or `atomics`   | Follow the [isolation checks](/troubleshooting#sharedarraybuffer).                            |
| `storage`                     | If `isolated` is `true`, check storage settings or try a different browser or profile.        |
| `gzip`, `worker` or `wasm`    | Check the [required APIs](#required-web-apis) and try a current browser on the target device. |

If every check passes but the database still won’t open, [test access to the storage directory](/troubleshooting#storage). Even if the directory opens, the worker still needs to open the database file.

## Which browser should I use? {#minimum-browser-versions}

Test the browsers and profiles your users rely on. In particular, try private browsing if your users need it. Storage permissions can differ even on the same device. A passing test in the [Playground](/#practice) tells you that SQLite works on this site in your current browser.

## SharedArrayBuffer and page requirements {#important-security-requirements}

### 1. HTTPS environment

Use HTTPS in production or `http://localhost` for development. Check `window.isSecureContext` on the page where your code runs. A phone accessing a development server over plain HTTP at a LAN address may fail this check.

### 2. COOP/COEP headers

The library uses shared memory for storage operations. [Configure the server](/deployment#headers) to return these headers with the HTML page.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

After reloading, [`window.crossOriginIsolated`](https://developer.mozilla.org/en-US/docs/Web/API/Window/crossOriginIsolated) should be `true`. If isolation remains off, [diagnose the response](/troubleshooting#sharedarraybuffer).

### 3. Access to local files

The browser must grant access to the [origin private file system (OPFS)](/storage). The library uses [synchronous file handles](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemFileHandle/createSyncAccessHandle) inside a dedicated worker.

## Required Web APIs

The `storage` check only detects `getDirectory()`. The worker also needs `createSyncAccessHandle()`, which is available only in dedicated workers. You can’t test it in the page’s console.

| Capability                                                                                                               | Use in the library                                  |
| ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `gzip` — [DecompressionStream](https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream)                     | Unpack the bundled gzip data                        |
| `wasm` — WebAssembly                                                                                                     | Run SQLite                                          |
| `worker` — Web Workers                                                                                                   | Run SQLite separately from the page                 |
| `sharedMemory` and `atomics` — SharedArrayBuffer and Atomics                                                             | Coordinate operations between workers               |
| `storage` — OPFS                                                                                                         | Open the site’s private storage directory           |
| [Synchronous file handles](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemFileHandle/createSyncAccessHandle) | Read and write database files in a dedicated worker |
| `digest` — Web Crypto                                                                                                    | Compare migration history                           |
| `copyFile` — Writable file streams                                                                                       | Copy versioned databases                            |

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
