import {
  DestroyRef,
  InjectionToken,
  computed,
  effect,
  inject,
  signal,
  type Provider,
} from "@angular/core";
import type {
  OpenDBOptions,
  SQLParams,
  transactionCallback,
} from "../types/DB.js";
import { Connection } from "./connection.js";
import { Query } from "./state.js";

type Input<T> = T | (() => T);
function value<T>(source: Input<T>) {
  return typeof source === "function" ? (source as () => T)() : source;
}

class SqlService {
  private readonly state;
  readonly sqlite = computed(() => this.state().sqlite);
  readonly loading = computed(() => this.state().loading);
  readonly error = computed(() => this.state().error);

  constructor(private owner: Connection) {
    this.state = signal(owner.snapshot());
    inject(DestroyRef).onDestroy(
      owner.subscribe(() => this.state.set(owner.snapshot())),
    );
  }
  private read<T>(
    first: boolean,
    sql: Input<string>,
    params?: Input<SQLParams>,
  ) {
    // Capture the component scope here, not the application injector's lifetime.
    const read = new Query<T>(this.owner, first);
    const snapshot = signal(read.snapshot());
    inject(DestroyRef).onDestroy(
      read.subscribe(() => snapshot.set(read.snapshot())),
    );
    effect(() => read.set(value(sql), value(params)));
    return {
      data: computed(() => snapshot().data),
      loading: computed(() => snapshot().loading),
      error: computed(() => snapshot().error),
      refresh: read.refresh,
    };
  }
  query<T = unknown>(sql: Input<string>, params?: Input<SQLParams>) {
    const { data: rows, ...state } = this.read<T[]>(false, sql, params);
    return { rows, ...state };
  }
  first<T = unknown>(sql: Input<string>, params?: Input<SQLParams>) {
    const { data: row, ...state } = this.read<T | null>(true, sql, params);
    return { row, ...state };
  }
  exec(sql: string, params?: SQLParams) {
    return this.owner.exec(sql, params);
  }
  transaction<T>(fn: transactionCallback<T>) {
    return this.owner.transaction(fn);
  }
}

export const Sql = new InjectionToken<SqlService>(
  "Web SQLite (configure provideSql)",
);
export function provideSql(name: string, options?: OpenDBOptions): Provider {
  return {
    provide: Sql,
    useFactory: () => {
      const owner = new Connection(name, options);
      inject(DestroyRef).onDestroy(owner.mount());
      return new SqlService(owner);
    },
  };
}
