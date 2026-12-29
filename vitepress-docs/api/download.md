---
description: Request a browser download of the committed SQLite database from a click handler.
---

# db.download

Request a download of the same committed snapshot as [`db.export()`](/api/export). Available since 2.6.0 without an extension.

`db.download(options?: { signal?: AbortSignal }): Promise<void>`

**Returns** a promise that resolves when the library sends the request. The browser chooses where to save the file and may block the download. Check the browser’s downloads to confirm the file arrived.

**Options** — Pass `{ signal: controller.signal }` and call `controller.abort()` to cancel before the request goes to the browser.

**Errors** — A closed connection, an aborted request or a failed snapshot rejects the promise. See [snapshot limits](/api/export).

## Example

Run [the export example](/api/export) to create `notes`. Finish any transaction before requesting a download. The snapshot includes the whole main database, even rows hidden by a filter.

Add the button below in a page module. If your app already has `notes` open, reuse that connection and call only `await db.download()` in your click handler.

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

Choose **Download notes**. Look for `notes-0.0.0.sqlite3` on a fresh run. The suggested filename includes the active migration version.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
