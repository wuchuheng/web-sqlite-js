---
description: Copy the active main database to an independent SQLite File and understand what the snapshot includes.
---

# db.export

Copy the active main database into a browser `File` without starting a download. For a download button, use [`db.download()`](/api/download).

`db.export(options?: { signal?: AbortSignal }): Promise<File>`

**Treat the file as sensitive.** It contains every table in the main database, and unused pages can still contain deleted data. The metadata catalog, attached databases and earlier versions stay separate.

Finish any manual transaction or await `db.transaction()` before exporting. Awaiting `db.export()` inside a transaction callback would block the callback.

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

The filename includes the migration version. A database that has never been written to can produce an empty file. Later writes, a rollback or closing the connection leave the returned file unchanged. [Compare two snapshots of the same draft](/tutorials/backup).

## Why did the export fail or block a write?

- **Delayed write** — The connection queues operations and SQLite holds a read lock while copying the file. Writers may wait for the copy to finish.
- **Rejected export** — Check for a closed connection, a read failure or an unsupported journal mode such as WAL or OFF.
- **Cancellation** — Pass `{ signal: controller.signal }` and call `controller.abort()`. The copy checks the signal between chunks.
- **Large file** — `file.arrayBuffer()` needs space for the entire file in memory. If you have a writable stream, use `file.stream().pipeTo(writable)` instead.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
