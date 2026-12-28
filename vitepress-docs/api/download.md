---
description: Request a browser download of the committed SQLite database from a click handler.
---

# db.download

**New in 2.6.0.** Call `await db.download()` from a click handler to download the same committed snapshot as [`db.export()`](/api/export). The suggested filename includes the migration version, for example `notes-1.2.0.sqlite3`. No extension is required.

`db.download(options?: { signal?: AbortSignal }): Promise<void>` resolves after requesting the download. The browser controls the save location and may block the request. A resolved promise cannot confirm that a file reached disk. Pass `{ signal: controller.signal }` to cancel before dispatch. As with `db.export()`, wait for any transaction to finish first.

A closed connection, an aborted request or a failed snapshot rejects the promise. See [snapshot limits](/api/export).

## Example

After running [the export example](/api/export), try this in a page module. If your app already has `notes` open, reuse that connection and call only `await db.download()` in your handler.

```js
import openDB from "web-sqlite-js";

const button = document.createElement("button");
button.textContent = "Download notes";
document.body.append(button);
button.addEventListener("click", async () => {
  const db = await openDB("notes");
  try {
    await db.download();
  } finally {
    await db.close();
  }
});
```

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
