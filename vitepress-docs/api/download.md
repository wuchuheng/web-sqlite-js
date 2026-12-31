---
description: Request a browser download of the committed SQLite database from a click handler.
---

# db.download

Call `db.download()` from a click handler to request a browser download. It creates the same committed snapshot as [`db.export()`](/api/export) and handles the temporary download link for you.

`db.download(options?: { signal?: AbortSignal }): Promise<void>`

**Treat the file as sensitive.** It includes the whole main database, even rows hidden by a filter. Unused pages can still contain deleted data.

Call `db.download()` outside transactions.

- **Manual transaction** — Commit to include your changes or roll back to discard them. If you leave the transaction open, the snapshot fails.
- **`db.transaction()`** — Wait for the transaction to finish. The download queues behind it, so awaiting the download inside the callback would leave each waiting for the other.

**Returns** a promise that resolves when the library sends the request. The browser chooses where to save the file and may block the download. Check the browser’s downloads to confirm the file arrived.

**Options** — Pass `{ signal: controller.signal }` and call `controller.abort()` to cancel before the request goes to the browser. Once the browser receives the request, the signal can no longer cancel the download.

**Errors** — A closed connection, an aborted request or a failed snapshot rejects the promise. See [snapshot limits](/api/export).

## Example

If your app already has `notes` open, call `await db.download()` on that connection in your click handler. Skip the `openDB()` and `db.close()` calls below.

For a standalone example, add this button in a page module. A database that has never been written to can produce an empty file.

To include a `notes` table, you can run [the export example](/api/export) once before clicking the button. Its `CREATE TABLE` statement creates the table. You can skip the `db.export()` and `console.log()` lines because `db.download()` takes its own snapshot.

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
