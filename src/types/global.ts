import type { DBInterface, DatabaseRecord } from "./DB.js";

/**
 * Event emitted when a database is opened or closed
 */
export interface DatabaseChangeEvent {
  /**
   * What happened: 'opened' | 'closed'
   */
  action: "opened" | "closed";

  /**
   * Which database changed (normalized name, e.g., "myapp.sqlite3")
   */
  dbName: string;

  /**
   * All currently opened database names
   */
  databases: string[];
}

/**
 * Global namespace for web-sqlite-js
 * Provides direct access to opened database instances and event subscription
 *
 * @example
 * ```typescript
 * // Access database directly (v2.1.0+)
 * const record = window.__web_sqlite.databases["myapp.sqlite3"];
 * await record.db.query("SELECT * FROM users");
 * const migration = record.migrationSQL.get("1.0.0");
 *
 * // Subscribe to database changes
 * const unsubscribe = window.__web_sqlite.onDatabaseChange((event) => {
 *   console.log(`Database ${event.action}: ${event.dbName}`);
 * });
 * ```
 */
export interface WebSqliteNamespace {
  /**
   * Map of currently opened database records
   * Key: normalized database name (e.g., "myapp.sqlite3")
   * Value: Database record with SQL mappings and DB interface (v2.1.0+)
   * @readonly
   */
  readonly databases: Record<string, DatabaseRecord>;

  /**
   * Subscribe to database open/close events
   * @param callback - Called when a database is opened or closed
   * @returns Unsubscribe function
   * @example
   * ```typescript
   * const unsubscribe = window.__web_sqlite.onDatabaseChange((event) => {
   *   if (event.action === "opened") {
   *     console.log("New database:", event.dbName);
   *   }
   * });
   * // Later: unsubscribe();
   * ```
   */
  onDatabaseChange(callback: (event: DatabaseChangeEvent) => void): () => void;
}

/** Database keys omit one trailing .sqlite3 suffix. */
export type DatabaseEventDetail = { readonly dbName: string };
export type DatabaseSnapshot = Readonly<Partial<Record<string, DBInterface>>>;

declare global {
  interface Window {
    /** Read again after each open or close to get the current membership. */
    readonly sqlite?: DatabaseSnapshot;
    readonly __web_sqlite: WebSqliteNamespace;
  }

  interface WindowEventMap {
    "web-sqlite:ready": Event;
    "web-sqlite:opened": CustomEvent<DatabaseEventDetail>;
    "web-sqlite:closed": CustomEvent<DatabaseEventDetail>;
  }
}
