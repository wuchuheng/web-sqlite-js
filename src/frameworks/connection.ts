import type {
  DBInterface,
  OpenDBOptions,
  SQLParams,
  SqlValue,
  Transaction,
  transactionCallback,
} from "../types/DB.js";
import { Store, failure, type Status } from "./store.js";

const readOnly = Symbol.for("web-sqlite-js.readonly");
type AdapterDB = DBInterface & { [readOnly]: DBInterface["query"] };

// Wait for the previous owner, including an open that finishes after unmount.
const closing = new Map<string, Promise<void>>();

export function bindings(params?: SQLParams): SQLParams | undefined {
  if (params === undefined) return;
  // instanceof misses buffers and views created by a different window.
  function copy(value: SqlValue) {
    if (value === null || typeof value !== "object") return value;
    return ArrayBuffer.isView(value) ? new Uint8Array(value) : value.slice(0);
  }
  return Array.isArray(params)
    ? params.map(copy)
    : Object.fromEntries(
        Object.entries(params).map(([key, v]) => [key, copy(v)]),
      );
}

function equal(a: SqlValue, b: SqlValue) {
  if (Object.is(a, b)) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  if (ArrayBuffer.isView(a) !== ArrayBuffer.isView(b)) return false;
  const left = ArrayBuffer.isView(a) ? a : new Uint8Array(a);
  const right = ArrayBuffer.isView(b) ? b : new Uint8Array(b);
  return left.length === right.length && left.every((v, i) => v === right[i]);
}

export function sameBindings(a?: SQLParams, b?: SQLParams): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (Array.isArray(a)) {
    return (
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((v, i) => equal(v, b[i]))
    );
  }
  return (
    !Array.isArray(b) &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]))
  );
}

function scoped(tx: Transaction): Transaction {
  return {
    exec: (sql, params) => tx.exec(sql, bindings(params)),
    query: (sql, params) => tx.query(sql, bindings(params)),
  };
}

type DatabaseState = Readonly<Status & { sqlite: DBInterface | undefined }>;
const opening: DatabaseState = Object.freeze({
  sqlite: undefined,
  loading: true,
  error: null,
});

export class Connection extends Store<DatabaseState> {
  private opening?: Promise<DBInterface>;
  private readonly key: string;
  private generation = 0;
  private active = false;

  constructor(
    private name: string,
    private options: OpenDBOptions = {},
  ) {
    super(opening);
    this.key = name.trim().replace(/\.sqlite3$/, "");
  }

  mount = () => {
    if (typeof window === "undefined") return () => {};
    this.active = true;
    const current = this.generation;
    if (!this.opening) {
      this.opening = this.open(current).then(
        (sqlite) => {
          if (current === this.generation)
            this.publish(
              Object.freeze({ sqlite, loading: false, error: null }),
            );
          return sqlite;
        },
        (reason) => {
          const error = failure(reason);
          if (current === this.generation)
            this.publish(
              Object.freeze({ sqlite: undefined, loading: false, error }),
            );
          throw error;
        },
      );
      // Setup can fail before any consumer subscribes.
      void this.opening.catch(() => {});
    }
    return () => {
      if (this.generation !== current || !this.active) return;
      this.active = false;
      // React Strict Mode immediately attaches the same owner again.
      queueMicrotask(() => {
        if (this.active || this.generation !== current) return;
        this.generation++;
        const previous = closing.get(this.key);
        const close = this.opening!.then(
          (db) => db.close(),
          () => previous,
        );
        this.opening = undefined;
        closing.set(this.key, close);
        this.publish(opening);
        void close
          .catch((error) => console.error("SQLite close failed", error))
          .finally(() => {
            if (closing.get(this.key) === close) closing.delete(this.key);
          });
      });
    };
  };

  private async open(current: number) {
    const { openDB } = await import("../main.js");
    this.assertActive(current);
    await closing.get(this.key);
    this.assertActive(current);
    return openDB(this.name, this.options);
  }

  private assertActive(current: number) {
    if (!this.active || this.generation !== current)
      throw new Error("SQLite provider has been disposed");
  }

  async database() {
    const current = this.generation;
    // A child's mount effect can run before its provider in the same commit.
    if (!this.active) await Promise.resolve();
    this.assertActive(current);
    const db = await this.opening!;
    this.assertActive(current);
    return db;
  }

  async read<T>(sql: string, params?: SQLParams) {
    const db = (await this.database()) as AdapterDB;
    return db[readOnly]<T>(sql, params);
  }

  async exec(sql: string, params?: SQLParams) {
    const snapshot = bindings(params);
    return (await this.database()).exec(sql, snapshot);
  }

  async transaction<T>(fn: transactionCallback<T>) {
    return (await this.database()).transaction((tx) => fn(scoped(tx)));
  }
}
