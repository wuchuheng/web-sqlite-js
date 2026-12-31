---
description: Copy the active main database to an independent SQLite File and understand what the snapshot includes.
---

# db.export

Copy the committed contents of the active main database into a browser `File` without starting a download or upload. For a download button, use [`db.download()`](/api/download).

`db.export(options?: { signal?: AbortSignal }): Promise<File>`

**Treat the file as sensitive.** It contains every table in the main database, and unused pages can still contain deleted data. The metadata catalog, attached databases and earlier versions stay separate.

Export outside transactions. If you started a manual transaction, commit it to include your changes or roll it back to discard them. The export starts its own transaction and will fail if yours is still open.

If you use `db.transaction()`, wait for it to finish before exporting. The export queues behind the transaction, so awaiting `db.export()` inside the callback would leave each waiting for the other.

## Example

```js
import openDB from "web-sqlite-js";

const db = await openDB("notes");
try {
  await db.exec("CREATE TABLE IF NOT EXISTS notes(body TEXT)");
  const file = await db.export();
  console.log(file.name, file.type); // notes-0.0.0.sqlite3 application/vnd.sqlite3
} finally {
  await db.close();
}
```

The filename includes the migration version, so two exports can have the same name even if the data has changed. Later writes, a rollback or closing the connection leave the returned file unchanged. [Compare two snapshots of the same draft](/tutorials/backup).

A database that has never been written to can produce an empty file.

For large files, `file.arrayBuffer()` needs space for the entire file in memory. If you have a writable stream, use `file.stream().pipeTo(writable)` instead.

## Why did the export fail or block a write?

- **Delayed write** — The connection queues operations and SQLite holds a read lock while copying the file. Writers may wait for the copy to finish.
- **Rejected export** — Check for a closed connection, an open manual transaction or a failure to verify or read the active file.
- **Unsupported journal mode** — Check the main database with `PRAGMA main.journal_mode`. Export supports `DELETE`, `PERSIST`, `TRUNCATE` and `MEMORY`. It rejects `WAL` and `OFF`.
- **Cancellation** — Create a controller with `const controller = new AbortController()` and pass `{ signal: controller.signal }` to `db.export()`. To cancel, call `controller.abort()`. A queued export checks the signal when its turn arrives. During the copy, it checks between chunks. A cancelled export rejects without returning a file.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
