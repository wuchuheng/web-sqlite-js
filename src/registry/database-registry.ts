import type { DatabaseRecord } from "../types/DB";
import { globalNamespace } from "../global/namespace";
import type { DatabaseSnapshot } from "../types/global";

/**
 * Normalizes a database filename to ensure consistent registry keys.
 * - Appends `.sqlite3` suffix if not present
 * - Trims whitespace
 *
 * @param filename - The database filename to normalize
 * @returns Normalized database name
 *
 * @example
 * normalizeDatabaseName("myapp") // "myapp.sqlite3"
 * normalizeDatabaseName("myapp.sqlite3") // "myapp.sqlite3"
 * normalizeDatabaseName("  myapp  ") // "myapp.sqlite3"
 */
export function normalizeDatabaseName(filename: string): string {
  const trimmed = filename.trim();
  if (!trimmed.endsWith(".sqlite3")) {
    return `${trimmed}.sqlite3`;
  }
  return trimmed;
}

/**
 * Database registry error types.
 */
export class DatabaseAlreadyOpenError extends Error {
  constructor(filename: string) {
    super(`Database '${filename}' is already open`);
    this.name = "DatabaseAlreadyOpenError";
  }
}

export class DatabaseNotFoundError extends Error {
  constructor(filename: string) {
    super(`Database '${filename}' is not registered`);
    this.name = "DatabaseNotFoundError";
  }
}

export const shortName = (name: string) => name.slice(0, -".sqlite3".length);

class DatabaseRegistryImpl {
  private readonly databases = new Map<string, DatabaseRecord>();
  private readonly opening = new Set<string>();
  private snapshot: DatabaseSnapshot = Object.freeze(Object.create(null));
  private readonly publishEvents = !("sqlite" in window);

  install() {
    if (!this.publishEvents) return;
    Object.defineProperty(window, "sqlite", { get: () => this.snapshot });
    window.dispatchEvent(new Event("web-sqlite:ready"));
  }

  private refreshViews() {
    const next: Record<string, DatabaseRecord["db"]> = Object.create(null);
    for (const [name, record] of this.databases) {
      next[shortName(name)] = record.db;
    }
    this.snapshot = Object.freeze(next);
    globalNamespace._updateDatabases(Object.fromEntries(this.databases));
  }

  private publish(action: "opened" | "closed", name: string) {
    this.refreshViews();
    if (this.publishEvents) {
      window.dispatchEvent(
        new CustomEvent(`web-sqlite:${action}`, {
          detail: { dbName: shortName(name) },
        }),
      );
    }
    globalNamespace._emitEvent({
      action,
      dbName: name,
      databases: this.list(),
    });
  }

  register(filename: string, record: DatabaseRecord): void {
    const name = normalizeDatabaseName(filename);
    if (this.databases.has(name)) throw new DatabaseAlreadyOpenError(name);
    this.opening.delete(name);
    this.databases.set(name, record);
    this.publish("opened", name);
  }

  unregister(filename: string): void {
    const name = normalizeDatabaseName(filename);
    if (this.databases.delete(name)) this.publish("closed", name);
  }

  get(filename: string): DatabaseRecord | undefined {
    return this.databases.get(normalizeDatabaseName(filename));
  }

  has(filename: string): boolean {
    return this.databases.has(normalizeDatabaseName(filename));
  }

  list(): string[] {
    return Array.from(this.databases.keys());
  }

  checkLock(filename: string): string {
    const name = normalizeDatabaseName(filename);
    if (this.opening.has(name) || this.databases.has(name)) {
      throw new DatabaseAlreadyOpenError(name);
    }
    return name;
  }

  acquireLock(filename: string): void {
    this.opening.add(this.checkLock(filename));
  }

  releaseLock(filename: string): void {
    this.opening.delete(normalizeDatabaseName(filename));
  }

  /** @internal Test reset. */
  _clear(): void {
    this.databases.clear();
    this.opening.clear();
    this.refreshViews();
  }
}

// Independent bundles share the same window-scoped namespace.
const registryKey = Symbol.for("web-sqlite-js.registry.v1");
const host = globalNamespace as typeof globalNamespace & {
  [registryKey]?: DatabaseRegistryImpl;
};
export const DatabaseRegistry = host[registryKey] ?? new DatabaseRegistryImpl();
if (!host[registryKey]) {
  Object.defineProperty(host, registryKey, { value: DatabaseRegistry });
  DatabaseRegistry.install();
}
