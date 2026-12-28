---
description: Copy the active main database to an independent SQLite File and understand what the snapshot includes.
---

# db.export

Use `db.export(options?: { signal?: AbortSignal }): Promise<File>` when your app needs a snapshot of the active main database. It returns a browser `File` without opening a download prompt.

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

Use `file.stream().pipeTo(writable)` for an existing writable stream. Read `file.arrayBuffer()` only if a complete in-memory copy fits. For a download button, use [`db.download()`](/api/download). The name includes the migration number, for example `notes-1.2.0.sqlite3`. The MIME type is `application/vnd.sqlite3`. A never-written database can be empty.

- The connection queues the export with other operations. Call it after awaiting `db.transaction()`. Awaiting a second operation on the same connection inside a transaction callback would block that transaction. Finish any manual transaction first.
- A SQLite read lock protects the copy. Writers may wait while bytes are captured. Later writes, rollback and closing the connection leave the returned File unchanged. A closed handle, unsupported journal mode such as WAL or OFF, or failed read rejects the operation. Pass `{ signal: controller.signal }` to cancel. The copy checks the signal between chunks.
- The file contains only the current main database. Keep the metadata catalog, attached databases and historical files separately if needed. A physical copy can include free pages containing deleted data. Treat the whole file as sensitive.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
