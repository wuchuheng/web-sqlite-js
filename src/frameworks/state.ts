import type { SQLParams, transactionCallback } from "../types/DB.js";
import { bindings, sameBindings, type Connection } from "./connection.js";

export type Status = { loading: boolean; error: Error | null };
const initial: Status = { loading: true, error: null };
function failure(reason: unknown): Error {
  return reason instanceof Error ? reason : new Error(String(reason));
}

// A view error must never turn a committed write into a failed SQL promise.
export function notify(update: () => void) {
  try {
    update();
  } catch (error) {
    console.error("[web-sqlite-js] Subscriber failed", error);
  }
}

class Store<S extends Status> {
  private listeners = new Set<() => void>();
  protected generation = 0;
  constructor(
    protected state: S,
    protected owner: Connection,
  ) {}

  snapshot = () => this.state;
  protected publish(state: S) {
    this.state = state;
    for (const update of this.listeners) notify(update);
  }
  protected start() {}
  protected get observed() {
    return this.listeners.size > 0;
  }

  subscribe = (update: () => void) => {
    this.listeners.add(update);
    if (this.listeners.size === 1 && typeof window !== "undefined")
      this.start();
    return () => {
      this.listeners.delete(update);
      if (!this.observed) ++this.generation;
    };
  };
}

type Result<T> = Status & { data: T | undefined };
export class Query<T> extends Store<Result<T>> {
  private sql?: string;
  private params?: SQLParams;
  constructor(
    owner: Connection,
    private first: boolean,
  ) {
    super({ ...initial, data: undefined }, owner);
  }

  matches(sql: string, params?: SQLParams) {
    return this.sql === sql && sameBindings(this.params, params);
  }

  set(sql: string, params?: SQLParams) {
    if (this.matches(sql, params)) return;
    this.sql = sql;
    this.params = bindings(params);
    this.generation++;
    this.publish({ ...initial, data: undefined });
    if (this.observed && typeof window !== "undefined") this.start();
  }

  protected start() {
    const current = this.generation;
    queueMicrotask(() => {
      if (
        this.sql !== undefined &&
        current === this.generation &&
        this.observed
      )
        void this.refresh().catch(() => {});
    });
  }

  refresh = async (): Promise<void> => {
    if (!this.observed || this.sql === undefined)
      throw new Error("Query is not active");
    const current = ++this.generation;
    const request = this.owner.read(this.sql, this.params);
    if (!this.state.loading) this.publish({ ...this.state, loading: true });
    try {
      const rows = await request;
      if (current === this.generation) {
        const data = this.first ? (rows[0] ?? null) : rows;
        this.publish({ data: data as T, loading: false, error: null });
      }
    } catch (reason) {
      if (current === this.generation)
        this.publish({ ...this.state, loading: false, error: failure(reason) });
      throw reason;
    }
  };
}

export class Action extends Store<Status> {
  private pending = 0;
  constructor(owner: Connection) {
    super(initial, owner);
  }

  protected start() {
    const current = this.generation;
    void this.owner.database().then(
      () => {
        if (current === this.generation)
          this.publish({ loading: false, error: null });
      },
      (reason) => {
        if (current === this.generation)
          this.publish({ loading: false, error: failure(reason) });
      },
    );
  }

  private async run<T>(operation: () => Promise<T>) {
    if (!this.observed) throw new Error("Action is not active");
    const current = ++this.generation;
    // Synchronous subscribers can change reactive bindings while handling loading.
    const request = operation();
    this.pending++;
    this.publish({ loading: true, error: null });
    let error: Error | null = null;
    try {
      return await request;
    } catch (reason) {
      error = failure(reason);
      throw reason;
    } finally {
      this.pending--;
      if (this.observed)
        this.publish({
          loading: this.pending > 0,
          error: current === this.generation ? error : this.state.error,
        });
    }
  }

  exec = (sql: string, params?: SQLParams) =>
    this.run(() => this.owner.exec(sql, params));
  transaction = <T>(fn: transactionCallback<T>) =>
    this.run(() => this.owner.transaction(fn));
}
