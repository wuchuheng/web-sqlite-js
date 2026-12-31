import { version as libraryVersion } from "../../package.json";
import { cancelled } from "../inspection/cancel";
import { snapshotSession } from "../inspection/session";
import {
  type InspectRequest,
  OpenDBArgs,
  PrepareRequest,
  PrepareResponse,
  SqliteEvent,
  WorkerOpenDBOptions,
} from "../types/message";
import {
  DatabaseRegistry,
  normalizeDatabaseName,
  shortName,
} from "../registry/database-registry";
import type {
  DBInterface,
  SQLParams,
  SqlLogOptions,
  ExecResult,
  ExecParams,
  InspectionResult,
  transactionCallback,
  DbTarget,
  DevTool,
  LogEntry,
  DatabaseRecord,
} from "../types/DB";
import {
  DEFAULT_VERSION,
  RELEASE_INDEX_SQL,
  RELEASE_LOCK_TABLE_SQL,
  RELEASE_TABLE_SQL,
  RELEASE_MIGRATION_F003_SQL,
  VERSION_RE,
} from "./constants";
import { validateAndHashReleases } from "./hash-utils";
import {
  copyFileHandle,
  copySnapshot,
  openVersionsDirectory,
  versionFilename,
} from "./opfs-utils";
import type {
  ReleaseConfigWithHash,
  ReleaseManagerDeps,
  ReleaseRow,
} from "./types";
import { compareVersions, getLatestReleaseVersion } from "./version-utils";
import { isLockError } from "./lock-utils";
import { validateHashTier1, validateHashTier2 } from "./hash-utils-two-tier";
import { HashMismatchError } from "./errors";

/**
 * Open and prepare a versioned database using release metadata.
 *
 * @param deps - Dependencies required to open the DB and communicate with the worker.
 * @returns A DatabaseRecord containing SQL Maps and DBInterface bound to the latest version.
 */
export const openReleaseDB = async ({
  filename,
  options,
  sendMsg,
  runMutex,
  logDispatcher,
  onChange,
  notifyChange,
  failureSignal,
}: ReleaseManagerDeps): Promise<DatabaseRecord> => {
  const releaseConfigs = await validateAndHashReleases(options?.releases);
  const hasReleaseConfig = releaseConfigs.length > 0;

  const normalizedFilename = normalizeDatabaseName(filename);
  const name = shortName(normalizedFilename);
  if (!name) throw new Error("Database name must be non-empty before .sqlite3");
  const versions = await openVersionsDirectory(name);

  const migrationSQLMap = new Map<string, string>();
  const seedSQLMap = new Map<string, string>();
  const originalMigrationSQLMap = new Map<string, string>();
  const originalSeedSQLMap = new Map<string, string | null>();

  const workerOptions: WorkerOpenDBOptions | undefined = options
    ? { debug: options.debug }
    : undefined;

  await sendMsg<void, OpenDBArgs>(SqliteEvent.OPEN, {
    filename: `${name}/metadata.sqlite3`,
    options: workerOptions,
    target: "meta",
  });

  // Worker helpers for meta vs active database targets.
  const _exec = async (
    sql: string,
    params?: SQLParams,
    target: DbTarget = "active",
    flags?: Pick<ExecParams, "transactionId" | "silentChange">,
  ): Promise<ExecResult> => {
    return await sendMsg<ExecResult, ExecParams>(SqliteEvent.EXECUTE, {
      sql,
      bind: params,
      target,
      ...flags,
    });
  };

  const _query = async <T = unknown>(
    sql: string,
    params?: SQLParams,
    target: DbTarget = "active",
    flags?: Pick<ExecParams, "transactionId" | "role">,
  ): Promise<T[]> => {
    if (typeof sql !== "string" || sql.trim() === "") {
      throw new Error("SQL query must be a non-empty string");
    }
    return await sendMsg<T[], ExecParams>(SqliteEvent.QUERY, {
      sql,
      bind: params,
      target,
      ...flags,
    });
  };

  const metaExec = (sql: string, params?: SQLParams) =>
    _exec(sql, params, "meta", { silentChange: true });
  const migrationExec = (sql: string) =>
    _exec(sql, undefined, "active", { silentChange: true });
  const metaQuery = <T = unknown>(sql: string, role?: string) =>
    _query<T>(sql, undefined, "meta", { role });

  /**
   * Ensures metadata tables exist and applies F-003 migration to add original SQL columns.
   * This function is idempotent and can be called multiple times without side effects.
   *
   * @example
   * ```ts
   * await ensureMetadata();
   * // Tables are created, migrations applied, default row inserted
   * ```
   */
  const ensureMetadata = async (): Promise<void> => {
    // 1. Create table with new schema (IF NOT EXISTS = idempotent)
    await metaExec(RELEASE_TABLE_SQL);
    await metaExec(RELEASE_INDEX_SQL);
    await metaExec(RELEASE_LOCK_TABLE_SQL);

    // 2. Migrate existing tables (add new columns if missing)
    // Check if columns already exist (avoid errors on re-run)
    const tableInfo = await metaQuery<{ sql: string }>(
      "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'release'",
    );

    if (tableInfo.length > 0) {
      const createSQL = tableInfo[0].sql;
      // Apply migrations if columns missing
      if (!createSQL.includes("originalMigrationSQL")) {
        await metaExec(RELEASE_MIGRATION_F003_SQL[0]);
        console.debug("[ensureMetadata] added originalMigrationSQL column");
      }
      if (!createSQL.includes("originalSeedSQL")) {
        await metaExec(RELEASE_MIGRATION_F003_SQL[1]);
        console.debug("[ensureMetadata] added originalSeedSQL column");
      }
    }

    // Only a fresh history may create the base file. A missing version must stay missing.
    const [first] = await metaQuery<{ version: string }>(
      "SELECT version FROM release ORDER BY id LIMIT 1",
    );
    if (first && first.version !== DEFAULT_VERSION) {
      throw new Error(`Missing initial version ${DEFAULT_VERSION} in metadata`);
    }
    if (!first) {
      await versions.getFileHandle(versionFilename(DEFAULT_VERSION), {
        create: true,
      });
      await metaExec(
        "INSERT INTO release (version, migrationSQLHash, seedSQLHash, originalMigrationSQL, originalSeedSQL, mode, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          DEFAULT_VERSION,
          null,
          null,
          null,
          null,
          "release",
          new Date().toISOString(),
        ],
      );
    }
  };

  await ensureMetadata();
  console.debug("[openDB] ensured metadata tables and default row");

  const readHistory = (role?: string) =>
    metaQuery<ReleaseRow>(
      "SELECT id, version, migrationSQLHash, seedSQLHash, originalMigrationSQL, originalSeedSQL, mode, createdAt FROM release ORDER BY id",
      role,
    );
  const history = await readHistory();
  if (!history.length) throw new Error("release metadata not initialized");
  let latestRow: Pick<ReleaseRow, "version" | "mode"> =
    history[history.length - 1];
  const releaseRows = history.filter((row) => row.mode === "release");

  console.debug(
    `[openDB] latest version: ${latestRow.version}, release rows: ${releaseRows.length}`,
  );

  const configByVersion = new Map<string, ReleaseConfigWithHash>();
  for (const config of releaseConfigs) {
    configByVersion.set(config.version, config);
  }

  // Supplied release configs exclude development copies. Restore those from disk.
  for (const row of history) {
    if (row.version === DEFAULT_VERSION) continue;
    if (row.originalMigrationSQL !== null) {
      originalMigrationSQLMap.set(row.version, row.originalMigrationSQL);
      originalSeedSQLMap.set(row.version, row.originalSeedSQL);
      if (!configByVersion.has(row.version)) {
        migrationSQLMap.set(row.version, row.originalMigrationSQL);
        seedSQLMap.set(row.version, row.originalSeedSQL ?? "");
      }
    }
  }

  // Metadata keeps the original SQL even when the supplied text is reformatted.
  for (const config of releaseConfigs) {
    migrationSQLMap.set(config.version, config.migrationSQL);
    seedSQLMap.set(config.version, config.normalizedSeedSQL ?? "");
    if (!originalMigrationSQLMap.has(config.version)) {
      originalMigrationSQLMap.set(config.version, config.originalMigrationSQL);
    }
    if (!originalSeedSQLMap.has(config.version)) {
      originalSeedSQLMap.set(config.version, config.originalSeedSQL);
    }
  }

  const latestReleaseVersion = getLatestReleaseVersion(
    releaseRows.filter((row) => row.version !== DEFAULT_VERSION),
  );

  // A development copy may contain experimental schema and data. Never use
  // that file as the source for an automatic application release.
  if (
    latestRow.mode === "dev" &&
    releaseConfigs.some(
      (config) => compareVersions(config.version, latestReleaseVersion) > 0,
    )
  ) {
    throw new Error(
      `Development version ${latestRow.version} is active. Reopen with the previous releases and call db.devTool.rollback("${latestReleaseVersion}") before applying new releases.`,
    );
  }

  // F-003: Two-tier validation (TASK-409)
  if (hasReleaseConfig) {
    // 1. Input: Create workerBridge for Tier 2 normalization
    const workerBridge = {
      sendMsg,
      sendPrepareMsg: (sql: string) =>
        sendMsg<PrepareResponse, PrepareRequest>(SqliteEvent.PREPARE, { sql }),
      terminate: () => {
        // No-op: Don't terminate worker from release manager
      },
    };

    // 2. Core: Two-tier validation for each release
    for (const row of releaseRows) {
      if (row.version === DEFAULT_VERSION) continue;

      const config = configByVersion.get(row.version);
      if (!config) {
        throw new Error(`Missing release config for ${row.version}`);
      }

      // 2a. Tier 1: Fast path validation for migrationSQL
      const migrationTier1Result = await validateHashTier1(
        config.migrationSQL,
        row.migrationSQLHash || "",
      );

      if (migrationTier1Result.needsTier2) {
        // Check if original SQL is available (for backward compatibility)
        const originalMigrationSQL = originalMigrationSQLMap.get(row.version);
        if (!originalMigrationSQL && row.originalMigrationSQL === null) {
          // Old database without original SQL - fall back to simple hash comparison
          throw new Error(`migrationSQL hash mismatch for ${row.version}`);
        }

        // 2b. Tier 2: Slow path validation for migrationSQL
        try {
          const migrationTier2Result = await validateHashTier2(
            originalMigrationSQL || row.originalMigrationSQL || "",
            config.migrationSQL,
            row.migrationSQLHash || "",
            migrationTier1Result.currentHash!,
            workerBridge,
            row.version,
            "migrationSQL",
          );

          // Auto-update hash on whitespace-only difference
          if (migrationTier2Result.normalizedMatch) {
            await metaExec(
              "UPDATE release SET migrationSQLHash = ? WHERE version = ?",
              [migrationTier2Result.newHash!, row.version],
            );
            console.debug(
              `[F-003] Auto-updated migrationSQL hash for ${row.version} (whitespace-only change)`,
            );
          }
        } catch (error) {
          if (error instanceof HashMismatchError) {
            // Re-throw enhanced error with context
            throw error;
          }
          throw error;
        }
      }

      // 2c. Tier 1: Fast path validation for seedSQL
      if (row.seedSQLHash !== null && config.seedSQLHash !== null) {
        const seedTier1Result = await validateHashTier1(
          config.normalizedSeedSQL || "",
          row.seedSQLHash,
        );

        if (seedTier1Result.needsTier2) {
          // Check if original SQL is available (for backward compatibility)
          const originalSeedSQL = originalSeedSQLMap.get(row.version);
          if (originalSeedSQL === undefined && row.originalSeedSQL === null) {
            // Old database without original SQL - fall back to simple hash comparison
            throw new Error(`seedSQL hash mismatch for ${row.version}`);
          }

          // 2d. Tier 2: Slow path validation for seedSQL
          try {
            const seedTier2Result = await validateHashTier2(
              originalSeedSQL || row.originalSeedSQL || "",
              config.normalizedSeedSQL || "",
              row.seedSQLHash,
              seedTier1Result.currentHash!,
              workerBridge,
              row.version,
              "seedSQL",
            );

            // Auto-update hash on whitespace-only difference
            if (seedTier2Result.normalizedMatch) {
              await metaExec(
                "UPDATE release SET seedSQLHash = ? WHERE version = ?",
                [seedTier2Result.newHash!, row.version],
              );
              console.debug(
                `[F-003] Auto-updated seedSQL hash for ${row.version} (whitespace-only change)`,
              );
            }
          } catch (error) {
            if (error instanceof HashMismatchError) {
              // Re-throw enhanced error with context
              throw error;
            }
            throw error;
          }
        }
      }
    }

    // 3. Output: Continue with remaining validation logic
    for (const config of releaseConfigs) {
      if (compareVersions(config.version, latestReleaseVersion) <= 0) {
        if (!releaseRows.find((row) => row.version === config.version)) {
          throw new Error(
            `Release config ${config.version} is within archived range but not recorded`,
          );
        }
      }
    }
  }

  // Serialize release operations using a metadata lock transaction.
  const withReleaseLock = async <T>(fn: () => Promise<T>): Promise<T> => {
    try {
      await metaExec("BEGIN IMMEDIATE");
    } catch (error) {
      if (isLockError(error)) {
        throw new Error("Release operation already in progress");
      }
      throw error;
    }
    try {
      await metaExec(
        "INSERT OR REPLACE INTO release_lock (id, lockedAt) VALUES (1, ?)",
        [new Date().toISOString()],
      );
      console.debug("[release] lock acquired");
      const result = await fn();
      await metaExec("COMMIT");
      console.debug("[release] lock released");
      return result;
    } catch (error) {
      try {
        await metaExec("ROLLBACK");
      } catch {
        // ignore rollback errors
      }
      console.debug("[release] lock released (rollback)");
      throw error;
    }
  };

  const activate = (row: Pick<ReleaseRow, "version" | "mode">) =>
    sendMsg<void, OpenDBArgs>(SqliteEvent.OPEN, {
      filename: `${name}/versions/${versionFilename(row.version, row.mode)}`,
      target: "active",
      replace: true,
    });

  // Keep the previous file and metadata authoritative until the new copy succeeds.
  const applyVersion = async (
    config: ReleaseConfigWithHash,
    mode: "release" | "dev",
  ): Promise<void> => {
    const source = await versions.getFileHandle(
      versionFilename(latestRow.version, latestRow.mode),
    );
    const dest = await versions.getFileHandle(
      versionFilename(config.version, mode),
      { create: true },
    );
    const next = { version: config.version, mode };
    let activated = false;
    try {
      await copyFileHandle(source, dest);
      await activate(next);
      activated = true;
      await migrationExec("BEGIN");
      await migrationExec(config.migrationSQL);
      if (config.normalizedSeedSQL)
        await migrationExec(config.normalizedSeedSQL);
      await migrationExec("COMMIT");
      await metaExec(
        "INSERT INTO release (version, migrationSQLHash, seedSQLHash, originalMigrationSQL, originalSeedSQL, mode, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          next.version,
          config.migrationSQLHash,
          config.seedSQLHash,
          config.originalMigrationSQL,
          config.originalSeedSQL,
          mode,
          new Date().toISOString(),
        ],
      );
    } catch (error) {
      if (activated) {
        // Never roll back a transaction that belongs to the application.
        try {
          await migrationExec("ROLLBACK");
        } catch {
          // The script may already have ended the transaction.
        }
        await activate(latestRow);
      }
      try {
        await versions.removeEntry(dest.name);
      } catch (removeError) {
        if ((removeError as Error).name !== "NotFoundError") throw removeError;
      }
      throw error;
    }
    latestRow = next;
  };

  if (hasReleaseConfig) {
    const newReleaseConfigs = releaseConfigs.filter(
      (config) => compareVersions(config.version, latestRow.version) > 0,
    );

    if (newReleaseConfigs.length > 0) {
      await withReleaseLock(async () => {
        for (const config of newReleaseConfigs) {
          await applyVersion(config, "release");
        }
      });
    }
  }

  await versions.getFileHandle(
    versionFilename(latestRow.version, latestRow.mode),
  );
  await activate(latestRow);

  // Public DB interface for the active DB.
  const exec = async (sql: string, params?: SQLParams): Promise<ExecResult> => {
    return runMutex(() => _exec(sql, params, "active"));
  };

  const query = async <T = unknown>(
    sql: string,
    params?: SQLParams,
    { role }: SqlLogOptions = {},
  ): Promise<T[]> => {
    return runMutex(() => _query<T>(sql, params, "active", { role }));
  };

  let transactionSequence = 0;
  const transaction = async <T>(fn: transactionCallback<T>): Promise<T> => {
    return runMutex(async () => {
      const transactionId = ++transactionSequence;
      const execInTransaction = (sql: string, params?: SQLParams) =>
        _exec(sql, params, "active", { transactionId });
      await execInTransaction("BEGIN");
      // Scoped methods bypass the mutex. Never let them join a later transaction.
      let active = true;
      const assertActive = () => {
        if (!active) throw new Error("Transaction is no longer active");
      };
      try {
        const result = await fn({
          exec: async (sql, params) => {
            assertActive();
            return execInTransaction(sql, params);
          },
          query: async <U = unknown>(
            sql: string,
            params?: SQLParams,
            { role }: SqlLogOptions = {},
          ) => {
            assertActive();
            return _query<U>(sql, params, "active", { transactionId, role });
          },
        });
        active = false;
        await execInTransaction("COMMIT");

        // Emit application log for transaction commit
        logDispatcher.dispatch({
          level: "info",
          data: { action: "commit", sql: "COMMIT", transactionId },
        });

        return result;
      } catch (error) {
        active = false;
        await execInTransaction("ROLLBACK");

        // Emit application log for transaction rollback
        logDispatcher.dispatch({
          level: "info",
          data: { action: "rollback", sql: "ROLLBACK", transactionId },
        });

        throw error;
      }
    });
  };

  const exportDatabase: DBInterface["export"] = async ({ signal } = {}) => {
    signal?.throwIfAborted();
    return runMutex(async () => {
      signal?.throwIfAborted();
      if (DatabaseRegistry.get(filename)?.db !== db)
        throw new Error("Database is closed");
      // BEGIN must succeed before we take responsibility for ending the transaction.
      await migrationExec("BEGIN");
      let snapshot: File;
      try {
        await _query("SELECT count(*) FROM main.sqlite_schema");
        const [mode] = await _query<{ journal_mode: string }>(
          "PRAGMA main.journal_mode",
        );
        if (
          !["delete", "persist", "truncate", "memory"].includes(
            mode?.journal_mode,
          )
        ) {
          throw new Error("Cannot export a database with this journal mode");
        }
        const file = versionFilename(latestRow.version, latestRow.mode);
        const paths = await _query<{ name: string; file: string }>(
          "PRAGMA database_list",
        );
        const path = paths.find((row) => row.name === "main")?.file;
        if (path?.replace(/^\//, "") !== `${name}/versions/${file}`) {
          throw new Error("Cannot verify the active SQLite file");
        }
        const handle = await versions.getFileHandle(file);
        snapshot = await copySnapshot(
          await handle.getFile(),
          `${name}-${latestRow.version}.sqlite3`,
          signal,
        );
      } finally {
        await migrationExec("ROLLBACK");
      }
      signal?.throwIfAborted();
      return snapshot;
    });
  };

  const cursors = snapshotSession(exportDatabase, logDispatcher);
  failureSignal?.addEventListener("abort", cursors.invalidate, { once: true });
  const close = async (): Promise<void> => {
    return runMutex(async () => {
      // A stale handle cannot close a replacement registered under the same name.
      if (DatabaseRegistry.get(filename)?.db !== db) return;
      cursors.invalidate();
      await sendMsg(SqliteEvent.CLOSE);
      DatabaseRegistry.unregister(filename);
      logDispatcher.dispatch({
        level: "info",
        data: { action: "close", dbName: normalizedFilename },
      });
    });
  };

  // Dev tooling for creating and rolling back dev versions.
  const assertExpectedVersion = (expectedVersion?: string) => {
    if (
      expectedVersion !== undefined &&
      expectedVersion !== latestRow.version
    ) {
      throw new Error(
        `The active version changed from ${expectedVersion} to ${latestRow.version}. Review the updated history before continuing.`,
      );
    }
  };
  const devToolRelease: DevTool["release"] = async (input, expectedVersion) => {
    return runMutex(async () => {
      assertExpectedVersion(expectedVersion);
      console.debug(`[devTool.release] start ${input.version}`);
      const [config] = await validateAndHashReleases([input]);
      if (!config) {
        throw new Error("devTool.release requires a valid release config");
      }
      if (compareVersions(config.version, latestRow.version) <= 0) {
        throw new Error("devTool.release version must be greater than latest");
      }
      const previous = latestRow;
      try {
        await withReleaseLock(() => applyVersion(config, "dev"));
      } catch (error) {
        if (latestRow !== previous) {
          latestRow = previous;
          await activate(previous);
        }
        throw error;
      }
      migrationSQLMap.set(config.version, config.migrationSQL);
      seedSQLMap.set(config.version, config.normalizedSeedSQL ?? "");
      originalMigrationSQLMap.set(config.version, config.originalMigrationSQL);
      originalSeedSQLMap.set(config.version, config.originalSeedSQL);
      cursors.invalidate();
      notifyChange();
    });
  };

  const devToolRollback: DevTool["rollback"] = async (
    version,
    expectedVersion,
  ) => {
    return runMutex(async () => {
      assertExpectedVersion(expectedVersion);
      if (!VERSION_RE.test(version)) {
        throw new Error(`Invalid version format: ${version}`);
      }
      if (version === latestRow.version) return;

      const rows = await readHistory();
      const target = rows.find((row) => row.version === version);
      if (!target) throw new Error(`Version not found: ${version}`);
      const toRemove = rows.filter((row) => row.id > target.id);
      if (toRemove.some((row) => row.mode !== "dev")) {
        throw new Error("Cannot rollback below the latest release version");
      }

      // Never create an empty replacement for a missing historical database.
      await versions.getFileHandle(versionFilename(version, target.mode));
      let activated = false;
      try {
        await withReleaseLock(async () => {
          await metaExec("DELETE FROM release WHERE mode = 'dev' AND id > ?", [
            target.id,
          ]);
          await activate(target);
          activated = true;
        });
      } catch (error) {
        if (activated) await activate(latestRow);
        throw error;
      }

      latestRow = target;
      cursors.invalidate();
      for (const row of toRemove) {
        migrationSQLMap.delete(row.version);
        seedSQLMap.delete(row.version);
        originalMigrationSQLMap.delete(row.version);
        originalSeedSQLMap.delete(row.version);
      }
      notifyChange();

      // Only remove files after the metadata commits and the old handle is closed.
      for (const row of toRemove) {
        const file = versionFilename(row.version, "dev");
        try {
          await versions.removeEntry(file);
        } catch (error) {
          if ((error as Error).name !== "NotFoundError") {
            throw new Error(
              `Rolled back to ${version}, but could not remove ${file}`,
              { cause: error },
            );
          }
        }
      }
    });
  };

  const devTool: DevTool = {
    release: devToolRelease,
    rollback: devToolRollback,
    openCursor: cursors.openCursor,
    execute: async (sql, bind, { signal, role } = {}) => {
      if (signal?.aborted) throw cancelled();
      const activation = latestRow;
      return runMutex(async () => {
        if (signal?.aborted) throw cancelled();
        if (
          DatabaseRegistry.get(filename)?.db !== db ||
          activation !== latestRow
        ) {
          throw new Error("The inspected database changed before execution.");
        }
        const cancellation = signal
          ? new Int32Array(new SharedArrayBuffer(4))
          : undefined;
        const abort = () => Atomics.store(cancellation!, 0, 1);
        signal?.addEventListener("abort", abort, { once: true });
        try {
          return await sendMsg<InspectionResult, InspectRequest>(
            SqliteEvent.INSPECT,
            {
              sql,
              bind,
              role,
              cancellation,
            },
          );
        } finally {
          signal?.removeEventListener("abort", abort);
        }
      });
    },
    previewSeed: (sql) =>
      runMutex(() =>
        sendMsg<void, ExecParams>(SqliteEvent.PREVIEW_SEED, {
          sql,
          target: "active",
          silentChange: true,
        }),
      ),
    getInfo: ({ role } = {}) =>
      runMutex(async () => {
        const [runtime] = await metaQuery<{ sqliteVersion: string }>(
          "SELECT sqlite_version() AS sqliteVersion",
          role,
        );
        return {
          filename: name,
          version: latestRow.version,
          mode: latestRow.mode,
          sqliteVersion: runtime.sqliteVersion,
          libraryVersion,
        };
      }),
    getReleases: ({ role } = {}) =>
      runMutex(async () => {
        const rows = await readHistory(role);
        return rows.map((row) => ({
          version: row.version,
          mode: row.mode,
          migrationSQL:
            row.originalMigrationSQL ?? migrationSQLMap.get(row.version) ?? "",
          seedSQL: row.originalSeedSQL ?? (seedSQLMap.get(row.version) || null),
        }));
      }),
  };

  // Implement onLog method using the log dispatcher from main
  const onLog = (callback: (log: LogEntry) => void): (() => void) => {
    return logDispatcher.register(callback);
  };

  const db: DBInterface = {
    export: exportDatabase,
    async download(options) {
      const file = await exportDatabase(options);
      options?.signal?.throwIfAborted();
      const link = document.createElement("a");
      link.download = file.name;
      const url = URL.createObjectURL(file);
      try {
        link.href = url;
        link.click();
      } finally {
        // Let the browser start reading the snapshot before revoking its URL.
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    },
    exec,
    query,
    transaction,
    close,
    onLog,
    onChange,
    devTool,
  };
  // Adapter reads must never execute the writes allowed by db.query().
  Object.defineProperty(db, Symbol.for("web-sqlite-js.readonly"), {
    value: <T>(sql: string, bind?: SQLParams) =>
      runMutex(() =>
        sendMsg<T[], ExecParams>(SqliteEvent.READ_ONLY, { sql, bind }),
      ),
  });

  // v2.1.0: Create DatabaseRecord for registry and global namespace
  // F-003: Include original SQL Maps
  const databaseRecord: DatabaseRecord = {
    migrationSQL: migrationSQLMap,
    seedSQL: seedSQLMap,
    originalMigrationSQL: originalMigrationSQLMap, // F-003
    originalSeedSQL: originalSeedSQLMap, // F-003
    db,
  };

  return databaseRecord;
};
