import { version as libraryVersion } from "../../package.json";
import {
  OpenDBArgs,
  PrepareRequest,
  PrepareResponse,
  SqliteEvent,
  WorkerOpenDBOptions,
} from "../types/message";
import { DatabaseRegistry } from "../registry/database-registry";
import type {
  DBInterface,
  SQLParams,
  ExecResult,
  ExecParams,
  InspectionResult,
  transactionCallback,
  DbTarget,
  DevTool,
  LogEntry,
  DatabaseRecord,
} from "../types/DB";
import { detectStructure } from "../migration/migration-detector";
import { migrateToV21 } from "../migration/auto-migrator";
import {
  DEFAULT_VERSION,
  RELEASE_INDEX_SQL,
  RELEASE_LOCK_TABLE_SQL,
  RELEASE_TABLE_SQL,
  RELEASE_MIGRATION_F003_SQL,
} from "./constants";
import { validateAndHashReleases } from "./hash-utils";
import {
  copyFileHandle,
  ensureDir,
  ensureFile,
  getDbPathForVersion,
  getDbHandleForVersion,
} from "./opfs-utils";
import type {
  ReleaseConfigWithHash,
  ReleaseManagerDeps,
  ReleaseRow,
} from "./types";
import {
  compareVersions,
  getDevVersionFilename,
  getLatestReleaseVersion,
  normalizeFilename,
} from "./version-utils";
import { isLockError } from "./lock-utils";
import { VERSION_RE } from "./constants";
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
}: ReleaseManagerDeps): Promise<DatabaseRecord> => {
  const releaseConfigs = await validateAndHashReleases(options?.releases);
  const hasReleaseConfig = releaseConfigs.length > 0;

  const normalizedFilename = normalizeFilename(filename);
  console.debug(`[openDB] normalized filename: ${normalizedFilename}`);

  // 2. Core: Setup directory structure
  const root = await navigator.storage.getDirectory();
  const baseDir = await ensureDir(root, normalizedFilename);
  console.debug(`[openDB] ensured directory: ${normalizedFilename}`);

  // v2.1.0: Auto-migrate v2.0.0 structure to v2.1.0
  // Declare SQL Maps early for migration (populated below)
  // F-003: Add original SQL Maps
  const migrationSQLMap = new Map<string, string>();
  const seedSQLMap = new Map<string, string>();
  const originalMigrationSQLMap = new Map<string, string>();
  const originalSeedSQLMap = new Map<string, string | null>();

  const structure = await detectStructure(baseDir);
  if (structure.version === "2.0.0") {
    console.debug(`[openDB] v2.0.0 structure detected, migrating to v2.1.0`);
    await migrateToV21(baseDir, migrationSQLMap, seedSQLMap);
    console.debug(`[openDB] migration complete`);
  }

  await ensureFile(baseDir, "default.sqlite3");
  console.debug("[openDB] ensured default.sqlite3");

  const workerOptions: WorkerOpenDBOptions | undefined = options
    ? { debug: options.debug }
    : undefined;

  await sendMsg<void, OpenDBArgs>(SqliteEvent.OPEN, {
    filename: `${normalizedFilename}/release.sqlite3`,
    options: workerOptions,
    target: "meta",
  });
  console.debug("[openDB] opened release.sqlite3");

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
    transactionId?: number,
  ): Promise<T[]> => {
    if (typeof sql !== "string" || sql.trim() === "") {
      throw new Error("SQL query must be a non-empty string");
    }
    return await sendMsg<T[], ExecParams>(SqliteEvent.QUERY, {
      sql,
      bind: params,
      target,
      transactionId,
    });
  };

  const metaExec = (sql: string, params?: SQLParams) =>
    _exec(sql, params, "meta", { silentChange: true });
  const migrationExec = (sql: string) =>
    _exec(sql, undefined, "active", { silentChange: true });
  const metaQuery = <T = unknown>(sql: string, params?: SQLParams) =>
    _query<T>(sql, params, "meta");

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

    // 3. Insert default row (idempotent: checks if exists)
    const defaults = await metaQuery<{ id: number }>(
      "SELECT id FROM release WHERE version = ? LIMIT 1",
      [DEFAULT_VERSION],
    );
    if (defaults.length === 0) {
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

  const readHistory = () =>
    metaQuery<ReleaseRow>(
      "SELECT id, version, migrationSQLHash, seedSQLHash, originalMigrationSQL, originalSeedSQL, mode, createdAt FROM release ORDER BY id",
    );
  const history = await readHistory();
  if (!history.length) throw new Error("release metadata not initialized");
  let latestRow: Pick<ReleaseRow, "version" | "mode"> =
    history[history.length - 1];
  const releaseRows = history.filter((row) => row.mode === "release");

  console.debug(
    `[openDB] latest version: ${latestRow.version}, release rows: ${releaseRows.length}`,
  );

  // v2.1.0: SQL Maps already declared earlier (after baseDir creation, for migration)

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

  // v2.1.0: Populate SQL Maps for existing releases from releaseConfigs
  // v2.1.0: Skip if already populated by migration (avoid overwriting migrated SQL)
  // F-003: Populate original SQL Maps (only if not already loaded from metadata)
  for (const config of releaseConfigs) {
    if (!migrationSQLMap.has(config.version)) {
      migrationSQLMap.set(config.version, config.migrationSQL);
    }
    if (!seedSQLMap.has(config.version)) {
      if (config.normalizedSeedSQL) {
        seedSQLMap.set(config.version, config.normalizedSeedSQL);
      } else {
        // Store empty string for versions without seed SQL
        seedSQLMap.set(config.version, "");
      }
    }
    // F-003: Store original SQL in Maps (only if not already loaded from metadata)
    // Metadata takes precedence over config because it has the TRUE original SQL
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
      filename: getDbPathForVersion(normalizedFilename, row.version, row.mode),
      target: "active",
      replace: true,
    });

  // Keep the previous file and metadata authoritative until the new copy succeeds.
  const applyVersion = async (
    config: ReleaseConfigWithHash,
    mode: "release" | "dev",
  ): Promise<void> => {
    const source = await getDbHandleForVersion(
      baseDir,
      latestRow.version,
      false,
      latestRow.mode,
    );
    const dest = await getDbHandleForVersion(
      baseDir,
      config.version,
      true,
      mode,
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
        await baseDir.removeEntry(dest.name);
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

  await getDbHandleForVersion(
    baseDir,
    latestRow.version,
    false,
    latestRow.mode,
  );
  await activate(latestRow);

  // Public DB interface for the active DB.
  const exec = async (sql: string, params?: SQLParams): Promise<ExecResult> => {
    return runMutex(() => _exec(sql, params, "active"));
  };

  const query = async <T = unknown>(
    sql: string,
    params?: SQLParams,
  ): Promise<T[]> => {
    return runMutex(() => _query<T>(sql, params, "active"));
  };

  let transactionSequence = 0;
  const transaction = async <T>(fn: transactionCallback<T>): Promise<T> => {
    return runMutex(async () => {
      const transactionId = ++transactionSequence;
      const execInTransaction = (sql: string, params?: SQLParams) =>
        _exec(sql, params, "active", { transactionId });
      await execInTransaction("BEGIN");
      try {
        const result = await fn({
          exec: execInTransaction,
          query: <U = unknown>(sql: string, params?: SQLParams) =>
            _query<U>(sql, params, "active", transactionId),
        });
        await execInTransaction("COMMIT");

        // Emit application log for transaction commit
        logDispatcher.dispatch({
          level: "info",
          data: { action: "commit", sql: "COMMIT", transactionId },
        });

        return result;
      } catch (error) {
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

  const close = async (): Promise<void> => {
    return runMutex(async () => {
      // A stale handle cannot close a replacement registered under the same name.
      if (DatabaseRegistry.get(filename)?.db !== db) return;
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
      notifyChange();
    });
  };

  const devToolRollback: DevTool["rollback"] = async (
    version,
    expectedVersion,
  ) => {
    return runMutex(async () => {
      assertExpectedVersion(expectedVersion);
      if (version !== DEFAULT_VERSION && !VERSION_RE.test(version)) {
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
      await getDbHandleForVersion(baseDir, version, false, target.mode);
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
      for (const row of toRemove) {
        migrationSQLMap.delete(row.version);
        seedSQLMap.delete(row.version);
        originalMigrationSQLMap.delete(row.version);
        originalSeedSQLMap.delete(row.version);
      }
      notifyChange();

      // Only remove files after the metadata commits and the old handle is closed.
      for (const row of toRemove) {
        const file = getDevVersionFilename(row.version);
        try {
          await baseDir.removeEntry(file);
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
    execute: (sql, params) =>
      runMutex(() =>
        sendMsg<InspectionResult, ExecParams>(SqliteEvent.INSPECT, {
          sql,
          bind: params,
          target: "active",
        }),
      ),
    previewSeed: (sql) =>
      runMutex(() =>
        sendMsg<void, ExecParams>(SqliteEvent.PREVIEW_SEED, {
          sql,
          target: "active",
          silentChange: true,
        }),
      ),
    getInfo: () =>
      runMutex(async () => {
        const [runtime] = await metaQuery<{ sqliteVersion: string }>(
          "SELECT sqlite_version() AS sqliteVersion",
        );
        return {
          filename: normalizedFilename,
          version: latestRow.version,
          mode: latestRow.mode,
          sqliteVersion: runtime.sqliteVersion,
          libraryVersion,
        };
      }),
    getReleases: () =>
      runMutex(async () => {
        const rows = await readHistory();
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
    exec,
    query,
    transaction,
    close,
    onLog,
    onChange,
    devTool,
  };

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
