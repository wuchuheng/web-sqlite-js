// sqlite3.worker.ts
import sqlite3InitModule, { Sqlite3, Sqlite3DB } from "./jswasm/sqlite3";
import { opfsFailure } from "./jswasm/opfs-response";
import { prepareSnapshot } from "./inspection/snapshot";
import { cancelled } from "./inspection/cancel";
import { rowBytes } from "./inspection/row-bytes";
import { watchCommits } from "./commit-changes";
import { readRows } from "./read-only";
import type { ExecParams, InspectionResult, SqlValue } from "./types/DB";
import { previewSeed } from "./release/preview-seed";
import {
  type CursorRequest,
  type InspectRequest,
  OpenDBArgs,
  PrepareRequest,
  PrepareResponse,
  SqliteEvent,
  type SqliteReqMsg,
  type SqliteResMsg,
  type WorkerLogEntry,
} from "./types/message";

import { configureLogger } from "./utils/logger";

let activeDb: Sqlite3DB | null = null;
let activeFilename: string | undefined;
let metaDb: Sqlite3DB | null = null;
let sqlite3: Sqlite3 | null = null;
let cursor: Awaited<ReturnType<typeof prepareSnapshot>> | undefined;
let cleanupFailure: Error | undefined;
let isDebug = false;
let changes: ReturnType<typeof watchCommits> | undefined;

// Log collection for structured logging
let workerLogs: WorkerLogEntry[] = [];

/**
 * Normalize SQL string by removing extra whitespace and comments.
 * This is a simple normalization that handles common SQL formatting differences.
 *
 * @param sql - The SQL string to normalize
 * @returns Normalized SQL string
 */
const normalizeSQLString = (sql: string): string => {
  // Remove single-line comments (-- style)
  let normalized = sql.replace(/--[^\n]*/g, "");

  // Remove multi-line comments (/* */ style)
  normalized = normalized.replace(/\/\*[\s\S]*?\*\//g, "");

  // Collapse multiple whitespace to single space
  normalized = normalized.replace(/\s+/g, " ");

  // Remove spaces around parentheses and operators
  normalized = normalized.replace(/\s*\(\s*/g, "(");
  normalized = normalized.replace(/\s*\)\s*/g, ")");
  normalized = normalized.replace(/\s*,\s*/g, ",");
  normalized = normalized.replace(/\s*;\s*/g, ";");

  // Trim leading/trailing whitespace
  normalized = normalized.trim();

  return normalized;
};

/**
 * Add a log entry to be sent with the next response
 */
const addLog = (level: WorkerLogEntry["level"], data: unknown) => {
  workerLogs.push({ level, data });
};

// Initial call to set up the logger state (starts disabled)
configureLogger(isDebug);

const handleOpen = async (payload: OpenDBArgs) => {
  if (typeof payload.filename !== "string") {
    throw new Error("Invalid payload for OPEN event: expected filename string");
  }

  if (!sqlite3) {
    sqlite3 = await sqlite3InitModule();
    console.debug(`Initialized sqlite3 module in worker.`);
  }

  let { filename } = payload;
  if (!filename.endsWith(".sqlite3")) {
    filename += ".sqlite3";
  }

  if (payload.options) {
    isDebug = payload.options.debug === true;
    // Re-configure logger based on the new isDebug state from user options
    configureLogger(isDebug);
  }

  const target = payload.target ?? "active";
  const replace = payload.replace === true;

  if (target === "meta") {
    if (metaDb && replace) {
      metaDb.close();
      metaDb = null;
    }
    if (!metaDb) {
      metaDb = new sqlite3!.oo1!.OpfsDb!(filename, "c");
      console.debug(`Opened metadata database: ${filename}`);
    }
    return;
  }

  if (activeDb && (!replace || filename === activeFilename)) return;
  if (activeDb && !sqlite3.capi.sqlite3_get_autocommit(activeDb)) {
    throw new Error("Finish the active transaction before switching versions.");
  }

  // Keep the original connection usable if opening the destination fails.
  const next = new sqlite3.oo1!.OpfsDb!(filename, "c");
  try {
    const nextChanges = watchCommits(sqlite3.capi, next);
    activeDb?.close();
    changes = nextChanges;
  } catch (error) {
    next.close();
    throw error;
  }
  activeDb = next;
  activeFilename = filename;
  console.debug(`Opened active database: ${filename}`);
};

/** SQLite parses the script and runs it once, even for WITH and RETURNING. */
function inspect(
  db: Sqlite3DB,
  { sql, bind, cancellation }: InspectRequest,
): InspectionResult {
  const capi = sqlite3!.capi;
  if (!capi.sqlite3_get_autocommit(db)) {
    throw new Error(
      "Finish the application's transaction before using the SQL console.",
    );
  }
  const start = performance.now();
  const columns: string[] = [];
  const rows: SqlValue[][] = [];
  let remainingBytes = 8 * 1024 * 1024;
  let truncated = false;
  const before = Number(db.changes(true, true));
  const previousId = db.selectValue("SELECT last_insert_rowid()");
  const interrupted = () => (cancellation ? Atomics.load(cancellation, 0) : 0);
  const beforeStatement = () => {
    if (interrupted()) throw cancelled();
  };
  beforeStatement();
  if (cancellation) capi.sqlite3_progress_handler(db, 1000, interrupted, 0);
  try {
    db.exec({
      sql,
      bind,
      beforeStatement,
      columnNames: columns,
      // Let SQLite keep oversized values on its side of the WASM boundary.
      rowMode: "stmt",
      callback(_, stmt) {
        const size = rowBytes(capi, stmt, remainingBytes);
        if (rows.length === 10000 || size > remainingBytes) {
          truncated = true;
          return false;
        }
        remainingBytes -= size;
        rows.push(stmt.get([]));
      },
    });
    if (!capi.sqlite3_get_autocommit(db)) {
      throw new Error(
        "The SQL console rolled back an unfinished transaction. Run BEGIN and COMMIT together.",
      );
    }
  } catch (error) {
    if (
      interrupted() &&
      error instanceof Error &&
      "resultCode" in error &&
      error.resultCode === capi.SQLITE_INTERRUPT
    )
      throw cancelled();
    throw error;
  } finally {
    if (cancellation) capi.sqlite3_progress_handler(db, 0, 0, 0);
    // A failed or incomplete console script must never capture subsequent app writes.
    if (!capi.sqlite3_get_autocommit(db)) {
      try {
        db.exec("ROLLBACK");
      } catch (error) {
        cleanupFailure = new Error(
          `Inspection rollback failed. Reopen and verify the database. ${String(error)}`,
        );
      }
    }
  }
  const changes = Number(db.changes(true, true)) - before;
  const lastId = db.selectValue("SELECT last_insert_rowid()");
  return {
    columns,
    rows,
    changes,
    truncated,
    ...(lastId !== previousId &&
    (typeof lastId === "number" || typeof lastId === "bigint")
      ? { lastInsertRowid: lastId }
      : {}),
    duration: performance.now() - start,
  };
}

function handleSQL(event: SqliteEvent, payload: ExecParams) {
  const { sql, bind, target, transactionId } = payload;
  if (typeof sql !== "string") throw new Error("Expected a SQL string");
  const db = target === "meta" ? metaDb : activeDb;
  if (!db) throw new Error("Database is not open");

  const start = performance.now();
  const source =
    event === SqliteEvent.INSPECT || event === SqliteEvent.PREVIEW_SEED
      ? "devtools"
      : target === "meta" || payload.silentChange
        ? "internal"
        : "app";
  const role = typeof payload.role === "string" && payload.role.trim();
  const context = { sql, bind, source, transactionId, ...(role && { role }) };
  try {
    let result: unknown;
    if (event === SqliteEvent.INSPECT) {
      result = inspect(db, payload);
    } else if (event === SqliteEvent.PREVIEW_SEED) {
      if (!sqlite3!.capi.sqlite3_get_autocommit(db)) {
        throw new Error(
          "Finish the active transaction before previewing seed SQL.",
        );
      }
      previewSeed(sqlite3!, db, sql);
    } else if (event === SqliteEvent.READ_ONLY) {
      try {
        result = readRows(sqlite3!, db, payload);
      } finally {
        // The read-only guard temporarily replaces the connection authorizer.
        changes?.observe();
      }
    } else if (event === SqliteEvent.QUERY) {
      result = db.selectObjects(sql, bind);
    } else {
      db.exec({ sql, bind });
      result = {
        changes: db.changes(),
        lastInsertRowid: db.selectValue("SELECT last_insert_rowid()"),
      };
    }
    const data = { ...context, duration: performance.now() - start };
    addLog("debug", data);
    if (isDebug) console.debug(data);
    return result;
  } catch (error) {
    addLog("error", {
      ...context,
      duration: performance.now() - start,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

/**
 * Handles PREPARE event (F-003).
 * Normalizes SQL using custom normalization for two-tier validation.
 *
 * Note: SQLite WASM build doesn't expose sqlite3_normalized_sql or sqlite3_expanded_sql,
 * so we implement our own SQL normalization.
 *
 * @example
 * ```typescript
 * const result = handlePrepare({ sql: "CREATE  TABLE  test ( id  INTEGER );" });
 * // Returns: { normalizedSQL: "CREATE TABLE test(id INTEGER);" }
 * ```
 *
 * @param payload - The prepare request payload containing SQL string.
 * @returns Normalized SQL string.
 * @throws {Error} If SQL is not a string.
 */
const handlePrepare = (payload: unknown): PrepareResponse => {
  // 1. Input validation.
  const { sql } = payload as PrepareRequest;
  if (typeof sql !== "string") {
    throw new Error("Invalid payload for PREPARE event: expected sql string");
  }

  // 2. Normalize SQL using custom function
  const normalizedSQL = normalizeSQLString(sql);

  // 3. Output: Return normalized SQL.
  return { normalizedSQL };
};

const handleClose = () => {
  if (activeDb) {
    changes = undefined;
    activeDb.close();
    activeDb = null;
    activeFilename = undefined;
  }
  if (metaDb) {
    metaDb.close();
    metaDb = null;
  }
  sqlite3 = null;
};

/**
 * Handles one worker message: executes the requested operation and posts the
 * response. Runs on the serial message queue (see {@link self.onmessage}),
 * never concurrently, because the SharedArrayBuffer OPFS protocol between
 * sqlite3.mjs and the async proxy is strictly single-flight.
 */
const handleMessage = async (
  msg: MessageEvent<SqliteReqMsg<unknown>>,
): Promise<void> => {
  const { id, event, payload } = msg.data;

  // Clear logs for this request
  workerLogs = [];
  const takeChange = () => {
    const change = changes?.take();
    return (payload as ExecParams)?.silentChange ? undefined : change;
  };

  try {
    if (opfsFailure || cleanupFailure) throw opfsFailure ?? cleanupFailure;
    if (
      sqlite3 === null &&
      event !== SqliteEvent.OPEN &&
      event !== SqliteEvent.CURSOR_OPEN
    ) {
      throw new Error("Database is not open");
    }

    let result: unknown = undefined;

    switch (event) {
      case SqliteEvent.OPEN:
        await handleOpen(payload as OpenDBArgs);
        break;

      case SqliteEvent.CURSOR_OPEN: {
        if (sqlite3) throw new Error("A snapshot requires a private worker.");
        Object.assign(globalThis, {
          sqlite3ApiConfig: { disable: { vfs: { opfs: true } } },
        });
        sqlite3 = await sqlite3InitModule();
        cursor = await prepareSnapshot(sqlite3, payload as CursorRequest);
        result = cursor.columns;
        break;
      }
      case SqliteEvent.CURSOR_FETCH: {
        if (!cursor) throw new Error("The snapshot cursor is closed.");
        const batch = cursor.fetch(payload as number);
        if (batch.done) {
          cursor.close();
          cursor = undefined;
        }
        result = batch;
        break;
      }
      case SqliteEvent.CURSOR_CLOSE:
        cursor?.close();
        cursor = undefined;
        break;

      case SqliteEvent.EXECUTE:
      case SqliteEvent.QUERY:
      case SqliteEvent.READ_ONLY:
      case SqliteEvent.INSPECT:
      case SqliteEvent.PREVIEW_SEED:
        result = handleSQL(event, payload as ExecParams);
        break;

      case SqliteEvent.CLOSE:
        handleClose();
        break;

      case SqliteEvent.PREPARE:
        result = handlePrepare(payload);
        break;

      default:
        throw new Error(`Unknown event: ${event}`);
    }

    if (opfsFailure || cleanupFailure) throw opfsFailure ?? cleanupFailure;
    // Include logs in response
    const res: SqliteResMsg<unknown> = {
      id,
      success: true,
      payload: result,
      changed: takeChange(),
      logs: workerLogs.length > 0 ? [...workerLogs] : undefined,
    };
    self.postMessage(res);
  } catch (err) {
    const fatal = opfsFailure ?? cleanupFailure;
    const errorObj =
      fatal ?? (err instanceof Error ? err : new Error(String(err)));
    cursor?.close();
    cursor = undefined;

    // Error-level logs must be visible even when debug logging is disabled,
    // so a failed operation leaves evidence in the worker console.
    const errorLog = workerLogs.find((entry) => entry.level === "error");
    if (!isDebug && errorLog && errorObj.name !== "AbortError") {
      console.error("[web-sqlite-js] worker error:", errorObj.message);
    }

    // Include logs in error response
    const res: SqliteResMsg<void> = {
      id,
      success: false,
      fatal: !!fatal,
      error: {
        name: errorObj.name,
        message: errorObj.message,
        stack: errorObj.stack,
      } as Error,
      changed: takeChange(),
      logs: workerLogs.length > 0 ? [...workerLogs] : undefined,
    };
    self.postMessage(res);
  }
};

/**
 * Serializes message handling so the worker never runs two operations
 * concurrently, and clears the queue if a handler rejects. The public API
 * already serializes via its run mutex; this queue is the worker's own
 * guarantee so a future caller-side bypass cannot corrupt the single-flight
 * SAB protocol.
 */
let messageQueue: Promise<void> = Promise.resolve();

self.onmessage = (msg: MessageEvent<SqliteReqMsg<unknown>>) => {
  messageQueue = messageQueue
    .then(() => handleMessage(msg))
    .catch(() => undefined);
};
