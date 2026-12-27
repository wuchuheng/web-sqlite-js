# web-sqlite-js Developer Tools Integration Guide

## Table of Contents

1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [Global Namespace API](#global-namespace-api)
4. [Database Operations](#database-operations)
5. [Schema Introspection](#schema-introspection)
6. [Logging and Debugging](#logging-and-debugging)
7. [Release Management](#release-management)
8. [Browser Requirements](#browser-requirements)
9. [TypeScript Types](#typescript-types)
10. [Error Handling](#error-handling)

---

## Overview

**web-sqlite-js** is a browser-based SQLite library that provides a full-featured SQL database running entirely in the browser using WebAssembly. It's designed for offline-first applications, progressive web apps (PWAs), and data-intensive browser tools.

### Key Features

- **Full SQLite Engine**: Compiled to WebAssembly for near-native performance
- **Persistent Storage**: OPFS (Origin Private File System) for robust storage
- **Non-blocking Architecture**: All operations run in a Web Worker
- **Type-Safe API**: Full TypeScript support
- **Release Versioning**: Built-in migration system for schema evolution
- **Global Namespace**: Direct database access via `window.sqlite[dbName]`

### Architecture

```mermaid
graph TB
    subgraph "Main Thread"
        App[User Application]
        GlobalNS[window.sqlite]
        Registry[Database Registry]
        LogDisp[Log Dispatcher]
        MainAPI[openDB/close API]
        Bridge[Worker Bridge]
        Mutex[Mutex Queue]
    end

    subgraph "Worker Thread"
        Worker[SQLite WASM]
    end

    subgraph "Storage"
        OPFS[OPFS File System]
        MetaDB[Metadata DB]
    end

    App -->|openDB| MainAPI
    MainAPI -->|register| Registry
    Registry -->|publish| GlobalNS
    MainAPI -->|serialize| Mutex
    Mutex --> Bridge
    Bridge -->|execute| Worker
    Worker -->|query| OPFS
    Worker -->|version check| MetaDB

    style GlobalNS fill:#9f9,stroke:#333,stroke-width:2px
```

---

## Quick Start

With web-sqlite-js 2.4.0-beta.1, read the current window's connections in the console or through DevTools. Both `openDB("users")` and `openDB("users.sqlite3")` use the key `users`. Only one of them can be open at a time in the same window. Each iframe has its own collection.

```js
const db = window.sqlite?.["users"];
if (db) console.table(await db.query("SELECT 1 AS ok"));
```

Each snapshot is read-only. Its values are the actual application connections, so SQL writes and calls to `close()` affect the application. To see later changes, read `window.sqlite` again. Listeners can subscribe before the first import.

| Event on `window`   | When it fires                                             | What to read                                     |
| ------------------- | --------------------------------------------------------- | ------------------------------------------------ |
| `web-sqlite:ready`  | Once when the collection becomes available, even if empty | `Object.keys(window.sqlite)`                     |
| `web-sqlite:opened` | After a successful open                                   | `window.sqlite[event.detail.dbName]`             |
| `web-sqlite:closed` | After a successful close                                  | `event.detail.dbName` identifies the removed key |

Install the listeners first and take one initial snapshot. Past events are never replayed. A failed open or close produces no lifecycle event. Unloading the page does not guarantee a final close notification.

```js
function watchDatabases(onNames) {
  function sync() {
    if (window.sqlite) onNames(Object.keys(window.sqlite));
  }

  window.addEventListener("web-sqlite:ready", sync);
  window.addEventListener("web-sqlite:opened", sync);
  window.addEventListener("web-sqlite:closed", sync);
  sync();

  return () => {
    window.removeEventListener("web-sqlite:ready", sync);
    window.removeEventListener("web-sqlite:opened", sync);
    window.removeEventListener("web-sqlite:closed", sync);
  };
}

const stop = watchDatabases(console.log);
// Call stop() when your view unmounts.
```

If another script already owns `window.sqlite`, the library leaves it untouched and skips these events. The legacy `window.__web_sqlite.databases["users.sqlite3"].db` and `onDatabaseChange` interface remain available.

## Global Namespace API

### Legacy `window.__web_sqlite`

Older releases use suffixed filenames and return records with release metadata. Subscribe only once when both APIs exist. Keep the original filename for legacy lookups. A legacy-only library loaded after the observer may require reopening the panel.

**Type Definition**:

```typescript
interface Window {
  readonly __web_sqlite: {
    /**
     * Map of currently opened database records
     * Key: normalized database name (e.g., "myapp.sqlite3")
     * Value: Database record with SQL mappings and DB interface
     */
    readonly databases: Record<string, DatabaseRecord>;

    /**
     * Subscribe to database open/close events
     * @returns Unsubscribe function
     */
    onDatabaseChange(
      callback: (event: {
        action: "opened" | "closed";
        dbName: string;
        databases: string[];
      }) => void,
    ): () => void;
  };
}
```

### Properties

| Property           | Type                             | Description                                |
| ------------------ | -------------------------------- | ------------------------------------------ |
| `databases`        | `Record<string, DatabaseRecord>` | Map of opened database records (read-only) |
| `onDatabaseChange` | `(callback) => () => void`       | Subscribe to database lifecycle events     |

### DatabaseRecord Structure

```typescript
interface DatabaseRecord {
  /** Map of version → migration SQL */
  migrationSQL: Map<string, string>;

  /** Map of version → seed SQL */
  seedSQL: Map<string, string>;

  originalMigrationSQL: Map<string, string>;
  originalSeedSQL: Map<string, string | null>;

  /** Database interface instance */
  db: DBInterface;
}
```

---

## Database Operations

These snippets use a development database named `myapp` with a `users(id, name, email)` table. Run the write examples only on disposable data. If you are inspecting the Playground, its table uses `username` in place of `name`.

### Query (SELECT)

```typescript
const db = window.sqlite?.["myapp"];
if (!db) throw new Error("Open myapp first");

// Basic query
const users = await db.query("SELECT * FROM users");

// With parameters (positional)
const user = await db.query("SELECT * FROM users WHERE id = ?", [1]);

// With parameters (named)
const matches = await db.query("SELECT * FROM users WHERE name LIKE $pattern", {
  $pattern: "%Alice%",
});

// With TypeScript type
interface User {
  id: number;
  name: string;
  email: string;
}
const typedUsers = await db.query<User>("SELECT id, name, email FROM users");
```

### Execute (INSERT, UPDATE, DELETE, DDL)

```typescript
// Insert with result
const result = await db.exec("INSERT INTO users (name, email) VALUES (?, ?)", [
  "Alice",
  "alice@example.com",
]);
console.log("Inserted row ID:", result.lastInsertRowid);
console.log("Rows affected:", result.changes);

// Update
await db.exec("UPDATE users SET email = ? WHERE id = ?", ["new@email.com", 1]);

// Delete
await db.exec("DELETE FROM users WHERE id = ?", [1]);

// DDL (CREATE TABLE, etc.)
await db.exec(`
  CREATE TABLE posts (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    authorId INTEGER,
    FOREIGN KEY (authorId) REFERENCES users(id)
  )
`);
```

### Transaction

```typescript
// All-or-nothing transaction
const result = await db.transaction(async (tx) => {
  const inserted = await tx.exec(
    "INSERT INTO users (name, email) VALUES (?, ?)",
    ["Bob", "bob@example.com"],
  );

  const userId = inserted.lastInsertRowid;
  if (userId == null) throw new Error("Missing inserted row ID");

  await tx.exec("INSERT INTO posts (title, authorId) VALUES (?, ?)", [
    "Hello World",
    userId,
  ]);

  return { success: true, userId };
});

// Automatic rollback on error
try {
  await db.transaction(async (tx) => {
    await tx.exec("INSERT INTO users (name, email) VALUES (?, ?)", [
      "Casey",
      "casey@example.com",
    ]);
    throw new Error("Validation failed"); // Triggers ROLLBACK
  });
} catch (error) {
  console.log("Transaction rolled back:", error);
}
```

### Close Database

```typescript
// Close database and release resources
await db.close();

// The next window.sqlite snapshot no longer contains myapp.
```

---

## Schema Introspection

### Get All Tables

```typescript
const tables = await db.query(`
  SELECT name FROM sqlite_master
  WHERE type='table'
  ORDER BY name
`);
console.log("Tables:", tables);
```

### Get Table Schema

```typescript
const schema = await db.query(`
  PRAGMA table_info(users)
`);
// Returns: {cid: number, name: string, type: string, notnull: number, dflt_value: any, pk: number}[]
```

### Get Indexes

```typescript
const indexes = await db.query(`
  SELECT * FROM sqlite_master
  WHERE type='index'
  AND tbl_name='users'
`);
```

### Get Foreign Keys

```typescript
const foreignKeys = await db.query(`
  PRAGMA foreign_key_list(users)
`);
```

### Get All SQL for Table

```typescript
const tableSQL = await db.query<{ sql: string }>(`
  SELECT sql FROM sqlite_master
  WHERE type='table'
  AND name='users'
`);
console.log("CREATE TABLE SQL:", tableSQL[0]?.sql);
```

### Access Release SQL

```typescript
const dbRecord = window.__web_sqlite.databases["myapp.sqlite3"];

// Get all migration SQL versions
console.log("Available versions:", Array.from(dbRecord.migrationSQL.keys()));

// Get migration SQL for specific version
const migration = dbRecord.migrationSQL.get("1.0.0");
console.log("Migration SQL:", migration);

// Get seed SQL for specific version
const seed = dbRecord.seedSQL.get("1.0.0");
console.log("Seed SQL:", seed);
```

---

## Logging and Debugging

### Structured Logging API

```typescript
const db = window.sqlite?.["myapp"];
if (!db) throw new Error("Open myapp first");

// Subscribe to log events
const unsubscribe = db.onLog((log) => {
  console.log(`[${log.level}]`, log.data);
});

// Log entry format
interface LogEntry {
  level: "info" | "debug" | "error";
  data: unknown;
}

// Examples of log data:
// SQL execution: {sql: "SELECT * FROM users", duration: 0.28, bind: []}
// Transaction: {action: "commit", sql: "COMMIT"}
// Error: {error: "SQLITE_CONSTRAINT: UNIQUE constraint failed", sql: "..."}
// Application: {action: "open", dbName: "myapp.sqlite3"}

// Unsubscribe later
unsubscribe();
```

### Filter by Log Level

```typescript
db.onLog((log) => {
  if (log.level === "error") {
    console.error(log.data);
  } else if (log.level === "debug") {
    console.debug(log.data);
  }
});
```

---

## Release Management

### Get Release History

On the 2.4 beta, use the live connection to read the current mode and the ordered history.

```typescript
const db = window.sqlite?.["myapp"];
if (!db) throw new Error("Open myapp first");
console.log(await db.devTool.getInfo());
console.table(await db.devTool.getReleases());
```

The app's `releases` list creates formal `release` versions. A tool calls `db.devTool.release(config)` to create and activate a persistent `dev` copy. A migration can include `seedSQL`, which runs after `migrationSQL`. To try only a seed without switching versions, use `await db.devTool.previewSeed(sql)`. It always discards its in-memory copy.

On a test database currently at the formal release `1.0.0`, use the following example. Rolling back permanently deletes newer development versions and their rows.

### Dev Tooling

```typescript
const db = window.sqlite?.["myapp"];
if (!db) throw new Error("Open myapp first");

// Create a new dev version
await db.devTool.release({
  version: "1.0.1",
  migrationSQL: "ALTER TABLE users ADD COLUMN age INTEGER;",
  seedSQL: "UPDATE users SET age = 25 WHERE age IS NULL;",
});

// Rollback to previous version
await db.devTool.rollback("1.0.0");

// Note: Cannot rollback below latest release version
```

---

## Browser Requirements

Use a secure context with cross-origin isolation, WebAssembly, a dedicated worker and OPFS synchronous file handles. Check the [browser requirements](https://web-sqlite-js.wuchuheng.com/browser-compatibility) in the target environment.

### HTTP Headers Requirement

**SharedArrayBuffer** requires COOP/COEP headers:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

**Verification**: Open browser console and check:

```javascript
// Check if SharedArrayBuffer is available
if (typeof SharedArrayBuffer !== "undefined") {
  console.log("SharedArrayBuffer is enabled");
} else {
  console.error("COOP/COEP headers not configured");
}
```

### OPFS Support Check

```javascript
// Check if OPFS is available
if ("storage" in navigator && "getDirectory" in navigator.storage) {
  console.log("OPFS is supported");
} else {
  console.error("OPFS not supported in this browser");
}
```

---

## TypeScript Types

### DBInterface

```typescript
interface DBInterface {
  exec(sql: string, params?: SQLParams): Promise<ExecResult>;
  query<T = unknown>(sql: string, params?: SQLParams): Promise<T[]>;
  transaction<T>(
    fn: (tx: Pick<DBInterface, "exec" | "query">) => Promise<T>,
  ): Promise<T>;
  close(): Promise<void>;
  onLog(callback: (log: LogEntry) => void): () => void;
  devTool: DevTool;
}

type SQLParams = SqlValue[] | Record<string, SqlValue>;

type SqlValue =
  | null
  | number
  | string
  | boolean
  | bigint
  | Uint8Array
  | ArrayBuffer;

type ExecResult = {
  changes?: number | bigint;
  lastInsertRowid?: number | bigint;
};

type LogEntry = {
  level: "info" | "debug" | "error";
  data: unknown;
};

type DevTool = {
  release(input: ReleaseConfig): Promise<void>;
  rollback(version: string): Promise<void>;
};
```

See [DatabaseRecord Structure](#databaserecord-structure) for the metadata on the legacy interface.

---

## Error Handling

### Common Errors

| Error                                              | Cause                                        | Solution                             |
| -------------------------------------------------- | -------------------------------------------- | ------------------------------------ |
| `[web-sqlite-js] SharedArrayBuffer is not enabled` | COOP/COEP headers not configured             | Configure HTTP headers               |
| `Database is already open`                         | Attempting to open same database twice       | Close existing or use different name |
| `SQLITE_CONSTRAINT: UNIQUE constraint failed`      | Duplicate value in UNIQUE column             | Handle duplicates in application     |
| `no such table: users`                             | Table doesn't exist or migration not applied | Check table name or run migration    |
| `near "SELECT": syntax error`                      | SQL syntax error                             | Fix SQL syntax                       |

### Error Handling Pattern

```typescript
try {
  const users = await db.query("SELECT * FROM users");
} catch (error) {
  if (!(error instanceof Error)) throw error;
  if (error.message.includes("no such table")) {
    console.error("Table doesn't exist - run migrations");
  } else if (error.message.includes("SQLITE_CONSTRAINT")) {
    console.error("Constraint violation:", error.message);
  } else {
    console.error("Database error:", error);
  }
}
```

---

## OPFS structure in 2.4.0-beta.1

```text
myapp/
  metadata.sqlite3
  versions/
    0.0.0.sqlite3
    1.0.0.sqlite3
    1.0.1.dev.sqlite3
```

`0.0.0` is reserved for the initial file. Derive the active filename from the reported version and mode. Keep the metadata file separate from the application data.

2.3.1 and 2.4.0-beta.0 use `myapp.sqlite3/` with `release.sqlite3`, `default.sqlite3` and sibling version files. The new library leaves that directory untouched. There is no automatic migration.

## Additional Resources

- **NPM Package**: [web-sqlite-js](https://www.npmjs.com/package/web-sqlite-js)
- **Documentation**: https://web-sqlite-js.wuchuheng.com
- **Repository**: https://github.com/wuchuheng/web-sqlite-js
- **Chrome Web Store**: https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh
- **Internal Docs**: `agent-docs/` directory in repository

---

## Quick Reference Card

Choose **Try it live** on the [Playground](https://web-sqlite-js.wuchuheng.com/#playground) and run this read-only example in the page console.

```javascript
const db = window.sqlite?.["local-demo"];
if (!db) throw new Error("Open the practice database first");

const stopLogging = db.onLog(({ level, data }) => console.log(level, data));
try {
  console.table(await db.query("SELECT * FROM users ORDER BY id"));
  console.table(await db.query("PRAGMA table_info(users)"));
} finally {
  stopLogging();
}
```

---

**Maintainer**: wuchuheng <root@wuchuheng.com>
**License**: MIT
**Homepage**: https://web-sqlite-js.wuchuheng.com
**Chrome Web Store**: https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh
