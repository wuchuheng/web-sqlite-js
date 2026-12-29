import type { SQLParams, transactionCallback } from "../types/DB.js";
import { bindings, sameBindings, type Connection } from "./connection.js";
import { Store, failure, type Status } from "./store.js";

const initial: Status = { loading: true, error: null };

type Result<T> = Status & { data: T | undefined };
export class Query<T> extends Store<Result<T>> {
  private generation = 0;
  private sql?: string;
  private params?: SQLParams;
  constructor(
    private owner: Connection,
    private first: boolean,
  ) {
    super({ ...initial, data: undefined });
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

  protected stop() {
    this.generation++;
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
    if (!this.state.loading || this.state.error)
      this.publish({ ...this.state, loading: true, error: null });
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
  private generation = 0;
  constructor(private owner: Connection) {
    super({ loading: false, error: null });
  }

  transaction = async <T>(fn: transactionCallback<T>) => {
    if (!this.observed) throw new Error("Action is not active");
    const current = ++this.generation;
    const request = this.owner.transaction(fn);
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
      this.publish({
        loading: this.pending > 0,
        error: current === this.generation ? error : this.state.error,
      });
    }
  };
}
