/**
 * A value which can be bound to a SQLite parameter.
 */
export type SqlValue =
  | null
  | number
  | string
  | boolean
  | bigint
  | Uint8Array
  | ArrayBuffer;

/** A bindable parameter collection: positional or named. */
export type SQLParams = SqlValue[] | Record<string, SqlValue>;

/**
 * Log entry with level and structured data
 */
export type LogEntry = {
  /**
   * Log level: 'info' | 'debug' | 'error'
   */
  level: "info" | "debug" | "error";

  /**
   * Log data (SQL, timing, errors, events, etc.)
   */
  data: unknown;
};

/** Main tables that may have changed. A null list invalidates the whole connection. */
export type DatabaseChange = {
  readonly tables: readonly string[] | null;
};

export type DbTarget = "active" | "meta";

/** Optional caller label for this statement's logs. Blank labels are omitted. */
export type SqlLogOptions = { role?: string };

export type ExecParams = SqlLogOptions & {
  sql: string;
  bind?: SQLParams;
  target?: DbTarget;
  transactionId?: number;
  silentChange?: boolean;
};

/**
 * Release configuration entry for versioned migrations.
 */
export type ReleaseConfig = {
  /** Three numeric components without leading zeros. The initial 0.0.0 is reserved. */
  version: string;
  /** Migration SQL to apply for this version. */
  migrationSQL: string;
  /** Optional seed SQL to apply after migration. */
  seedSQL?: string | null;
};

/**
 * Options for opening a database.
 */
export type OpenDBOptions = {
  /** Immutable release history configuration. */
  releases?: ReleaseConfig[];
  /** Enable SQL timing logs in the worker. */
  debug?: boolean;
};

/**
 * Metadata returned for non-query statements.
 * @property changes Number of rows changed by last operation (may be bigint on some builds).
 * @property lastInsertRowid Last inserted row id when applicable.
 */
export type ExecResult = {
  changes?: number | bigint;
  lastInsertRowid?: number | bigint;
};

/**
 * A prepared statement client wrapper.
 * @remarks The `stmtId` is optional and intended for debugging only; callers should not depend on it.
 */
export interface PreparedStatement {
  /**
   * Execute a SQL script (one or more statements) without returning rows.
   * Intended for migrations, schema setup, or bulk SQL execution.
   * @param sql - SQL string to execute.
   * @param params - Optional bind parameters for the statement.
   */
  exec(sql: string, params?: SQLParams): Promise<ExecResult>;

  /**
   * Execute a query and return all result rows as an array of objects.
   * @param sql - SELECT SQL to execute.
   * @param params - Optional bind parameters for the query.
   */
  query<T = unknown>(sql: string, params?: SQLParams): Promise<T[]>;

  /** Reset the statement cursor to allow re-execution with different parameters. */
  reset(): Promise<void>;

  /** Finalize the statement and release worker-side resources. Idempotent. */
  finalize(): Promise<void>;

  /** Optional debug-only statement id returned by the worker when the statement was prepared. */
  readonly stmtId?: number;
}

/** Primary DB interface used by client code. */
export interface DBInterface {
  /**
   * Copy committed main database bytes into a standalone SQLite File.
   * Call outside transaction callbacks. No download or upload is started.
   */
  export(options?: { signal?: AbortSignal }): Promise<File>;

  /**
   * Ask the browser to download the current snapshot as <name>-<version>.sqlite3.
   * Resolves when the request is dispatched. The browser controls saving.
   */
  download(options?: { signal?: AbortSignal }): Promise<void>;

  /**
   * Execute a SQL script (one or more statements) without returning rows.
   * Intended for migrations, schema setup, or bulk SQL execution.
   *
   * @param sql - SQL string to execute.
   * @param params - Optional bind parameters for the statement.
   * @returns Result metadata (changes, lastInsertRowid).
   *
   * @example
   * ```ts
   * await db.exec("CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT)");
   * await db.exec("INSERT INTO users (name) VALUES (?)", ["Alice"]);
   * ```
   */
  exec(sql: string, params?: SQLParams): Promise<ExecResult>;

  /**
   * Execute a query and return all result rows as an array of objects.
   *
   * @param sql - SELECT SQL to execute.
   * @param params - Optional bind parameters for the query.
   * @param options - Optional caller label for this query's logs.
   * @returns Array of result rows.
   *
   * @example
   * ```ts
   * const users = await db.query<{ id: number; name: string }>(
   *   "SELECT id, name FROM users WHERE id = ?",
   *   [1]
   * );
   * ```
   */
  query<T = unknown>(
    sql: string,
    params?: SQLParams,
    options?: SqlLogOptions,
  ): Promise<T[]>;

  /**
   * Execute a transaction with automatic rollback on error.
   *
   * @param fn - Transaction callback receiving transaction interface.
   * @returns Result of the transaction callback.
   *
   * @example
   * ```ts
   * await db.transaction(async (tx) => {
   *   await tx.exec("INSERT INTO users (name) VALUES (?)", ["Bob"]);
   *   await tx.exec("INSERT INTO posts (title) VALUES (?)", ["Hello"]);
   * });
   * ```
   */
  transaction<T>(fn: transactionCallback<T>): Promise<T>;

  /**
   * Close the database and release worker resources.
   *
   * @example
   * ```ts
   * await db.close();
   * ```
   */
  close(): Promise<void>;

  /**
   * Register a callback for database logs (worker SQL execution logs).
   *
   * @param callback - Function to receive log entries.
   * @returns Unregister function.
   *
   * @example
   * ```ts
   * const unregister = db.onLog((log) => {
   *   console.log(`[${log.level}]`, log.data);
   * });
   * // Later: unregister();
   * ```
   */
  onLog(callback: (log: LogEntry) => void): () => void;

  /** Invalidate cached data after a local write commit or version switch. */
  onChange(callback: (change: DatabaseChange) => void): () => void;

  /**
   * Dev tooling for creating and managing dev versions.
   */
  devTool: DevTool;
}

/**
 * Transaction callback interface.
 * Provides exec and query methods scoped to the transaction.
 */
export type transactionCallback<T> = (tx: Transaction) => Promise<T>;

/**
 * Transaction interface passed to transaction callbacks.
 * Await each operation inside the callback. Calls after it settles reject.
 */
export interface Transaction {
  /**
   * Execute a SQL statement within the transaction.
   */
  exec(sql: string, params?: SQLParams): Promise<ExecResult>;

  /**
   * Execute a query within the transaction.
   */
  query: DBInterface["query"];
}

/** Active migration and runtime versions for this open connection. */
export type DatabaseInfo = {
  /** OPFS directory name, with one optional .sqlite3 suffix removed from the input. */
  filename: string;
  /** Active migration version. The initial database uses 0.0.0. */
  version: string;
  /** The app defines releases. DevTools can activate local development copies. */
  mode: "release" | "dev";
  /** SQLite engine version returned by sqlite_version(). */
  sqliteVersion: string;
  /** Version of the web-sqlite-js package that opened this connection. */
  libraryVersion: string;
};

export type ReleaseInfo = Pick<DatabaseInfo, "version" | "mode"> & {
  migrationSQL: string;
  seedSQL: string | null;
};

/** First result set, in column order, including duplicate aliases and empty headers. */
export type InspectionResult = {
  columns: string[];
  rows: SqlValue[][];
  changes: number;
  lastInsertRowid?: number | bigint;
  duration: number;
  truncated: boolean;
};

/** Cancel a live script, or the full lifetime of a snapshot cursor. */
export type InspectionOptions = { signal?: AbortSignal };

/** A short batch may have more rows. Check done before requesting another. */
export type InspectionBatch = {
  rows: SqlValue[][];
  done: boolean;
  /** Worker fetch time, in milliseconds. */
  duration: number;
};

/** A forward-only read of a snapshot of the active main database. */
export type InspectionCursor = {
  readonly columns: string[];
  /** Defaults to 500 rows, with a 1,000 row and 2 MiB payload ceiling. */
  fetch(limit?: number): Promise<InspectionBatch>;
  /** Idempotent. Exhaustion and five idle minutes also close the cursor. */
  close(): Promise<void>;
};

export type DevTool = {
  /** Run once and inspect up to 10,000 rows or 8 MiB of values. Writes affect this connection. */
  execute(
    sql: string,
    params?: SQLParams,
    options?: InspectionOptions & SqlLogOptions,
  ): Promise<InspectionResult>;
  /** Prepare one read-only statement on an independent snapshot. */
  openCursor(
    sql: string,
    params?: SQLParams,
    options?: InspectionOptions,
  ): Promise<InspectionCursor>;
  /** Report the active migration, web-sqlite-js version and SQLite engine version. */
  getInfo(options?: SqlLogOptions): Promise<DatabaseInfo>;
  /** Read the ordered release history, including development versions. */
  getReleases(options?: SqlLogOptions): Promise<ReleaseInfo[]>;
  /** Run only this seed on a disposable in-memory copy of the current version. */
  previewSeed(seedSQL: string): Promise<void>;
  /**
   * Create a persistent development copy and switch the application to it.
   * To ship a formal migration, roll back and append it to openDB's releases.
   *
   * @param input - Release config with version, migration SQL, and optional seed SQL.
   * @param expectedVersion - Reject stale confirmations if the active version changed.
   *
   * @example
   * ```ts
   * await db.devTool.release({
   *   version: "1.0.1",
   *   migrationSQL: "ALTER TABLE users ADD COLUMN email TEXT",
   *   seedSQL: "UPDATE users SET email = 'test@example.com' WHERE email IS NULL",
   * });
   * ```
   */
  release(input: ReleaseConfig, expectedVersion?: string): Promise<void>;

  /**
   * Permanently delete newer dev copies and switch to the target.
   * The latest formal release is the earliest allowed target.
   * Supply expectedVersion to guard against an intervening release.
   */
  rollback(version: string, expectedVersion?: string): Promise<void>;
};

/**
 * Record containing database instance and its release SQL mappings.
 * Used in global namespace for v2.1.0+ to provide access to migration SQL.
 *
 * @example
 * ```typescript
 * const record: DatabaseRecord = {
 *   migrationSQL: new Map([["1.0.0", "CREATE TABLE..."]]),
 *   seedSQL: new Map([["1.0.0", "INSERT INTO..."]]),
 *   originalMigrationSQL: new Map([["1.0.0", "CREATE TABLE..."]]), // F-003
 *   originalSeedSQL: new Map([["1.0.0", "INSERT INTO..."]]), // F-003
 *   db: databaseInstance,
 * };
 *
 * // Access database
 * await record.db.query("SELECT * FROM users");
 *
 * // Access migration SQL
 * const migration = record.migrationSQL.get("1.0.0");
 *
 * // Access original SQL (F-003)
 * const originalMigration = record.originalMigrationSQL.get("1.0.0");
 * ```
 */
export interface DatabaseRecord {
  /**
   * Map of version → migration SQL
   * Key: semantic version (e.g., "1.0.0")
   * Value: migration SQL string
   */
  migrationSQL: Map<string, string>;

  /**
   * Map of version → seed SQL
   * Key: semantic version (e.g., "1.0.0")
   * Value: seed SQL string (empty string if no seed)
   */
  seedSQL: Map<string, string>;

  /**
   * Map of version → original migration SQL (F-003)
   * Key: semantic version (e.g., "1.0.0")
   * Value: original migration SQL string at release time
   * Used for two-tier validation (Tier 2: prepare normalization)
   */
  originalMigrationSQL: Map<string, string>;

  /**
   * Map of version → original seed SQL (F-003)
   * Key: semantic version (e.g., "1.0.0")
   * Value: original seed SQL string at release time (null if no seed)
   * Used for two-tier validation (Tier 2: prepare normalization)
   */
  originalSeedSQL: Map<string, string | null>;

  /**
   * Database interface instance
   */
  db: DBInterface;
}
