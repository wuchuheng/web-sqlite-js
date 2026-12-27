# Public database export and inspection charter

## Outcome and ownership

Give applications a browser-native backup of the currently committed main database. Keep version metadata, other databases, attachments and developer history separate. The application controls where to save it. The library owns the snapshot boundary and cancellation. The extension owns UI, query result files, inspection sessions and a legacy fallback. Keep the existing official WASM and single-file package.

## Public contract

```ts
const file = await db.export({ signal: controller.signal });
await file.stream().pipeTo(writable);
```

`db.export(options?: { signal?: AbortSignal }): Promise<File>` also works without arguments, with no extension installed. Use `application/vnd.sqlite3` and a sanitized `<name>-<migration>.sqlite3`, including `0.0.0`. Development copies keep their migration number. Return an independent File. The same File must still be readable after writes, a version switch, rollback and close. No prompt, URL, network call or download is implicit. A never-written empty database is a valid zero-byte SQLite database. A consumer can call `arrayBuffer()` explicitly if it can afford another full copy. A file is a snapshot of main, not a restore of the release catalog.

## Snapshot boundary

1. Queue behind ongoing operations using the same per-connection mutex as writes and version changes. Reject a closed or replaced handle. Users call export after awaiting a transaction. Transaction-scoped handles do not expose export.
2. Establish a SQLite read transaction with BEGIN and a read of main.sqlite_schema. Fail if the caller already owns a manual transaction. Only roll back the transaction we successfully began. A shared lock under rollback journaling prevents another SQLite writer from completing changes to the file during the copy. Reject WAL or unsupported journal configurations instead of returning a possibly incomplete main file.
3. Resolve the active file under that lock from the version row and verify the live main path. Check cancellation before queued work, between chunks and before returning. Build Blob parts from bounded copies of source bytes. Release the read transaction in finally on every outcome. Preserve the connection, schema, rowids and change notifications. Propagate I/O and allocation errors without partial success.
4. Reuse the public export for read-only cursor snapshots. Preserve the separate physical-file download in OPFS. Never rerun SQL to manufacture a result export.

## Decisions and tradeoffs

[SQLite's backup guide](https://sqlite.org/backup.html) describes copying under a read lock and the incremental backup API. The [locking rules](https://sqlite.org/lockingv3.html) are specific to rollback journaling. [VACUUM INTO](https://sqlite.org/lang_vacuum.html) compacts and can change implicit rowids. [Serialization](https://sqlite.org/c3ref/serialize.html) normally allocates a full database buffer in WASM. A locked file copy preserves bytes and avoids that extra WASM allocation. A backup includes free pages and may contain deleted data. Treat it as sensitive. Writers can wait while a snapshot is captured. The browser still needs storage proportional to the file size.

A direct [OPFS file handle read](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemFileHandle/getFile) can become unreadable when the file changes. Copy bytes into owned Blob parts before releasing the lock. [File](https://developer.mozilla.org/en-US/docs/Web/API/File/File) carries the suggested filename and inherits [stream()](https://developer.mozilla.org/en-US/docs/Web/API/Blob/stream) for standard browser destinations.

## Review and acceptance

- Reject returning the original OPFS File or creating a File from slices referencing mutable storage. An immutable copy is mandatory.
- Reject awaiting an app-supplied sink while holding a database lock. Pipe the returned File afterwards. A stalled consumer cannot stall database work.
- Reject creating an unbounded live cursor or replaying writes to classify statements. Use a disposable snapshot and one read-only statement. See [inspection and OPFS](INSPECTION_AND_OPFS_CHARTER.md).
- Browser tests must cover the public package with DevTools absent, header/size, downloads checked by a second SQLite implementation, post-write stability, stored values, cancellation, manual transaction ownership, empty and versioned names, rollback, stale handles and multiple databases. Keep the package import and types valid. Record failures and evidence before considering publication.

## Final isolation review

A saved transaction method can bypass the public mutex after the transaction callback returns. A late write could join the export read transaction and disappear on rollback. End the lifetime of both transaction methods when the callback resolves or throws, before sending COMMIT or ROLLBACK. Keep internal transaction control independent. Test saved methods from both outcomes during a later operation. Reject them before dispatch and verify that subsequent work still commits.

## Verification on 2026-12-28

- The 2.4.0-beta.2 tarball SHA-1 is `c03b5bf87523d67401bbd17cf0a546e2f26a35a1`. TypeScript accepted imports of the default opener and cursor type, a File result and its stream from the extracted package.
- Build, ESLint, type checking, 98 unit tests and 121 Chromium tests passed. The saved transaction test reproduced a successful late write before the guard and rejected it after the fix.
- In ten fresh Chromium 143 profiles with extensions disabled, the app exported a 34,177,024-byte versioned database, changed its contents and closed it before downloading the saved File. Node SQLite checked the filename, file integrity, label and 513 × 65,536 bytes of stored values in all ten profiles.
- The native SQLite panel passed Tables, Query, snapshot, Log and storage tests with this exact package. The extension project records large data and endurance results separately in `scripts/e2e/2026-12-28-beta2.md`.
- The documentation build and local site checks passed with the published 2.4.0-beta.1 Playground dependency. That build uses the older download path. Tests of the new public method used the extracted package.
