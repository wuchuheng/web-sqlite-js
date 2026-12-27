import { createWorkerBridge, type WorkerBridge } from "./worker-bridge";
import { createMutex } from "./utils/mutex/mutex";
import { createLogDispatcher } from "./logs/log-dispatcher";
import type { DBInterface, OpenDBOptions } from "./types/DB.js";
import { abilityCheck } from "./validations/shareBufferAbiliCheck";
import { openReleaseDB } from "./release/release-manager";
import { DatabaseRegistry } from "./registry/database-registry";

export type { DatabaseEventDetail, DatabaseSnapshot } from "./types/global.js";
export type {
  DatabaseInfo,
  ReleaseInfo,
  InspectionResult,
  InspectionOptions,
  InspectionBatch,
  InspectionCursor,
} from "./types/DB.js";

/**
 * Open a release-managed connection and expose it in this window's sqlite snapshot.
 * @throws If the name is already reserved, the environment is unsupported,
 * or initialization or release validation fails.
 */
export const openDB = async (
  filename: string,
  options?: OpenDBOptions,
): Promise<DBInterface> => {
  abilityCheck();
  if (typeof filename !== "string" || filename.trim() === "") {
    throw new Error("filename must be a non-empty string");
  }

  // Reserve before worker creation, including across independently loaded bundles.
  DatabaseRegistry.acquireLock(filename);
  let bridge: WorkerBridge | undefined;
  try {
    const logDispatcher = createLogDispatcher();
    const listeners = new Set<() => void>();
    const onChange = (callback: () => void) => {
      listeners.add(callback);
      return () => {
        listeners.delete(callback);
      };
    };
    const notifyChange = () => {
      for (const callback of [...listeners]) {
        try {
          callback();
        } catch (error) {
          console.error("[web-sqlite-js] onChange listener failed", error);
        }
      }
    };
    const failure = new AbortController();
    bridge = createWorkerBridge(logDispatcher, {
      notifyChange,
      onFatal: () => failure.abort(),
    });
    const record = await openReleaseDB({
      filename,
      options,
      sendMsg: bridge.sendMsg,
      runMutex: createMutex(),
      logDispatcher,
      onChange,
      notifyChange,
      failureSignal: failure.signal,
    });
    failure.signal.throwIfAborted();
    failure.signal.addEventListener(
      "abort",
      () => {
        if (DatabaseRegistry.get(filename) === record)
          DatabaseRegistry.unregister(filename);
      },
      { once: true },
    );
    DatabaseRegistry.register(filename, record);
    logDispatcher.dispatch({
      level: "info",
      data: { action: "open", dbName: filename },
    });
    return record.db;
  } catch (error) {
    DatabaseRegistry.releaseLock(filename);
    bridge?.terminate();
    throw error;
  }
};

export default openDB;
