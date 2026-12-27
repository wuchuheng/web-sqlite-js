# Incremental inspection, cancellation and OPFS recovery

**Status** — Reviewed for implementation. This extends the [beta inspection contract](DEVTOOLS_BETA.md). The published 2.4.0-beta.1 package does not implement these additions.

## Decisions

Keep **Run** on the application connection. Add an explicit **snapshot** mode for a single read query. SQLite parses the SQL. The caller chooses the mode before execution. An error, timeout, unsupported feature or cancellation must never cause a script to run again. Older clients can continue to call the existing execute method. Older libraries expose no cursor or confirmed cancellation capability.

Preserve the upstream SQLite 3.55.0 WASM input, the existing optimization pipeline and single-file delivery. The bundled JS already binds `sqlite3_progress_handler`, `sqlite3_deserialize`, `sqlite3_prepare_v3` and `sqlite3_stmt_readonly`. The worker plugin currently removes `sqlite3_js_db_export`. Use the library's coordinated file export for the snapshot.

## Public contract

```ts
type InspectionOptions = { signal?: AbortSignal };
type InspectionBatch = {
  rows: SqlValue[][];
  done: boolean;
  duration: number;
};
type InspectionCursor = {
  readonly columns: string[];
  fetch(limit?: number): Promise<InspectionBatch>;
  close(): Promise<void>;
};

// Additions to DevTool
interface DevTool {
  execute(
    sql: string,
    bind?: SQLParams,
    options?: InspectionOptions,
  ): Promise<InspectionResult>;
  openCursor(
    sql: string,
    bind?: SQLParams,
    options?: InspectionOptions,
  ): Promise<InspectionCursor>;
}
```

- The caller owns an `AbortController` for each operation. A cursor's signal covers opening, fetches and idle time. Keep the controller and cursor in the page where the database lives. The extension addresses each by document, database instance and request ID. Send plain results across the extension bridge.
- `execute` retains its current first-result semantics, 10,000-row preview cap, truncation flag, change count and optional insert ID. Statements with side effects, scripts and connection-local queries belong here.
- `openCursor` returns the ordered headers, including empty and duplicate names, before returning any rows. Bind once. A fetch defaults to 500 rows and accepts integers from 1 through 1,000. Each batch preserves positional values, nulls, binary data and 64-bit integers. Duration measures worker fetch time in milliseconds. Snapshot creation is measured separately by the caller.
- Budget at most 2 MiB of values per batch, counting UTF-8 text, blob bytes and at least eight bytes per cell. JSON escaping, base64 and transport envelopes can increase the wire size. A short batch can have `done: false`. Inspect the next row before copying it into JS, keep at most one pending row and fail explicitly if a single row exceeds the budget. Stop when SQLite reaches DONE, including on an exact multiple of the limit. An empty result returns `{ rows: [], done: true, duration }`.
- Reject invalid limits and concurrent fetches without disturbing the active request. Exhaustion, execution failures, abort, explicit close, successful version switch and database close release the cursor. Close is idempotent. Fetch after disposal rejects. Bound ownership to one open or opening cursor per connection and reject an overlapping open. Expire abandoned cursors after five idle minutes between fetches. A fresh request always creates a fresh snapshot.

## Snapshot path

1. Reserve the cursor on the database instance before awaiting work. Check cancellation and current instance identity. Call `db.export({ signal })` outside the release mutex because export owns that mutex. Export must return an immutable, independently copied `File` for the active main database. Propagate transaction, WAL and storage failures. A raw OPFS file reference that can become invalid on the next write is unsuitable.
2. Release the application lock as soon as export finishes. Structured-clone the File into a disposable worker using the existing inline worker entry. Disable OPFS initialization for this worker. Copy file slices into a checked SQLite allocation and deserialize into a private memory database with read-only and free-on-close flags. Handle an empty database explicitly. Close or free each allocation exactly once, including on partial failure. Report insufficient memory without changing the application connection. Incremental fetching bounds the transferred rows. Peak memory also includes the database image and SQLite query workspace, including sort space.
3. Enable query-only mode and install an authorizer before preparing user SQL. Permit read operations and safe query expressions, including SELECT, read-only WITH and EXPLAIN SELECT. Deny attachment, file output, transaction control, PRAGMA and writes, including RETURNING. Require a read-only statement with columns. Reject embedded NULs, empty input and a second statement using SQLite's prepare tail. Accept comments, trailing delimiters and semicolons inside literals. Never split SQL with a regular expression. The snapshot excludes temporary tables, attached files and connection-specific functions.
4. Wrap the prepared handle with ownership, retain it between fetches and advance via `step()`. No count pass, OFFSET replay or collection of all rows. Finalize and close on normal disposal. Abort may terminate the dedicated worker during initialization or a long step. Reject outstanding reads, detach listeners, clear timers and discard stale replies on every exit. Database writes after capture neither change this view nor invalidate it. Version switches and close invalidate even pending opens. The cursor never commits to the application, produces an application change event or appears in the database registry.

## Live cancellation

1. Reject a pre-aborted request. Recheck inside the existing mutex before dispatch and verify the original database instance and activation are still current. A version string alone can match after rollback and recreation. An aborted request waiting behind an application transaction must never execute later.
2. Give each cancellable live inspection its own shared 32-bit flag. The page stores into the flag on abort. A queued worker message alone cannot interrupt synchronous WASM. Check the flag before each statement and from a SQLite progress callback approximately every 1,000 VM instructions. Never call SQLite from that callback. Clear the callback in a finally block **before** transaction cleanup. Detach the signal listener on settlement.
3. Report `AbortError` only for a skipped statement or an interruption confirmed by SQLite. A successful return wins a late cancellation. An interrupt is cooperative and cannot preempt blocking filesystem I/O. Retain the mutex until a definitive worker response or terminal failure. Never abandon a pending write with a client-side promise race.
4. Reject an existing manual application transaction. If a console transaction remains open, roll it back after removing the progress handler. Earlier autocommitted statements may persist. Preserve the worker's commit notification on error, including after partial success. Keep existing log attribution and distinguish a deliberate interruption from a worker fault. A failed cleanup or unconfirmed worker timeout must make the affected handle unavailable and report an uncertain outcome. Never retry the SQL automatically.

## Live preview budget after scale review

A row count alone allows a single 100 MiB blob to overwhelm the extension transport. Limit the live result to 10,000 rows and 8 MiB of cumulative values, whichever comes first. Apply the same per-cell accounting as the cursor before copying each row from SQLite into JavaScript. A 10,000-row result with 96 numeric columns costs 7,680,000 bytes and must fit. Transport encoding and SQLite's own working memory have separate costs.

Preserve headers, complete preceding rows, change counts, commit signals and subsequent statements in the script. Set `truncated` when a row would exceed the budget, even if the first row is already too large. A successful write with a large RETURNING value remains successful and runs once. Keep the snapshot's explicit 2 MiB single-row error because skipping a row would invalidate a complete traversal. Test both paths, the exact byte boundary and mixed text and binary values.

## OPFS failure boundary

One of three baseline runs failed while opening a second database and seeding 513 blobs of 65,536 bytes. It reported a missing `xFileSize` result and SQLite code `-1` before the extension opened a preview. The other two reached the size guard with a 34,177,024-byte file. This is evidence of an intermittent library-path fault. The exact triggering interleaving remains unproven.

The VFS uses a shared response slot and `-1` as its pending marker. A delayed notification can wake a subsequent waiter. A timeout can also leave the previous operation in flight. The present single wait can expose the marker as a SQLite result. The proxy's default six handle attempts can spend 4,500 ms in backoff alone, longer than the 3,000 ms VFS watchdog.

- Keep one operation in flight. Wait in a loop until the response slot changes or a single monotonic deadline expires. Recheck after every wake, including timeout. Bound proxy backoff below the VFS deadline and retain the 5,000 ms worker watchdog above it. Normal contention should report a SQLite busy error.
- Ensure every proxy dispatch reports exactly one completion or terminal fault, including exceptions outside individual handlers. Validate the size payload before using it. A missing or malformed reply, an unresponsive proxy or an expired deadline invalidates the channel. Return a defined SQLite I/O failure, surface the failed operation and elapsed time, and prevent all further use of its shared buffers. Even a wrapper such as `xAccess` that normally converts a failed lookup to absence must propagate a terminal fault. A late reply cannot satisfy a new call.
- Terminate the affected worker and proxy on terminal failure. Reject pending requests, ignore late messages and release registry ownership only for that exact instance. Keep unrelated databases available. Let a fresh open perform SQLite recovery. Preserve the original failure if cleanup also fails. Never silently delete a database, mark a failed release as applied or claim a write was rolled back without confirmation.

## Delivery and acceptance

1. Cover the wait protocol and bridge with deterministic tests for early notifications, timeout, late and malformed replies, thrown proxy handlers and stale IDs. Verify a replacement instance remains registered after an old failure. Change the VFS glue and proxy source, regenerate the embedded proxy through the existing build, and verify the original WASM input remains unchanged.
2. Add public types in `src/types/DB.ts` and re-export them from `src/main.ts`. Keep worker messages private in `src/types/message.ts`. Implement inspection handling in `src/worker.ts` and focused helpers. Connect cancellation, cursor lifetime and database identity in `src/release/release-manager.ts` and `src/worker-bridge.ts`. Coordinate the File export contract separately.
3. In isolated browser tests, read 100,000 ordered rows across batches, verify each ID and the total, test exact boundaries, byte-limited batches, huge rows, empty headers, duplicate columns, bigint, blobs and bound parameters. Between fetches, write on the active database and prove that the snapshot remains stable. Verify a slow cursor scan leaves live queries responsive. Reject writes and mixed scripts without executing their first statement.
4. Interrupt a large recursive query and a transactional write. Check application state, change notifications, prior commits, a queued cancellation, a late abort, subsequent writes, abort during cursor open and fetch, double close, switch, close and same-name reopen. Verify a cancelled operation cannot affect its successor.
5. Repeat the two-database archive fixture with and without the extension. Record successes and failures, timing, operation names and watchdog states. Verify integrity after reopen, large-file read-only preview in the extension and continued access to the sibling database. Record an intermittent failure even if a subsequent attempt passes. Run type, lint, targeted unit and browser checks, then the integrated release suite before publication.

## Review after the first scale run

The original five-second round trip watchdog can disconnect a healthy application while the operator is reading a slow plan or deciding to press Stop. Give live inspection the same 60-second deadline as a snapshot step. Keep a per-operation OPFS deadline and honor an explicit bridge timeout. Keep the default for ordinary application requests. A large schema fixture must create its tables in a transaction. The first test with 1,000 independent commits reached the application deadline. Never retry an interrupted write. Confirm that a live read running for more than five seconds can still be interrupted and the same connection reused.

The row editor exposed a logging failure after binding an integer beyond JavaScript's safe range. A console formatter must never fail a successful database operation. Pass values to the native console as objects, without stringifying them or expanding every byte. Verify a debug transaction with a 64-bit key and a binary parameter. Preserve the established post-close error message when terminating the worker.
