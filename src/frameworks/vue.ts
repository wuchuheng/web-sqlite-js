import {
  computed,
  inject,
  onScopeDispose,
  shallowRef,
  toValue,
  watchEffect,
  type InjectionKey,
  type MaybeRefOrGetter,
  type Plugin,
} from "vue";
import type { OpenDBOptions, SQLParams } from "../types/DB.js";
import { Connection } from "./connection.js";
import { Action, Query, type Status } from "./state.js";

const key: InjectionKey<Connection> = Symbol("Web SQLite");
export function createSql(name: string, options?: OpenDBOptions): Plugin {
  return {
    install(app) {
      const owner = new Connection(name, options);
      app.provide(key, owner);
      app.onUnmount(owner.mount());
    },
  };
}

function owner() {
  const db = inject(key);
  if (!db) throw new Error("Install app.use(createSql(name)) before mounting.");
  return db;
}

type Params = MaybeRefOrGetter<SQLParams | undefined>;
function observe<T extends Status>(store: {
  snapshot: () => T;
  subscribe: (cb: () => void) => () => void;
}) {
  const snapshot = shallowRef(store.snapshot());
  onScopeDispose(
    store.subscribe(() => {
      snapshot.value = store.snapshot();
    }),
  );
  return {
    snapshot,
    loading: computed<boolean>(() => snapshot.value.loading),
    error: computed<Error | null>(() => snapshot.value.error),
  };
}

function useRead<T>(
  first: boolean,
  sql: MaybeRefOrGetter<string>,
  params?: Params,
) {
  const read = new Query<T>(owner(), first);
  watchEffect(() => read.set(toValue(sql), toValue(params)), { flush: "sync" });
  const { snapshot, loading, error } = observe(read);
  return {
    data: computed(() => snapshot.value.data),
    loading,
    error,
    refresh: read.refresh,
  };
}

export function useQuery<T = unknown>(
  sql: MaybeRefOrGetter<string>,
  params?: Params,
) {
  const { data: rows, ...state } = useRead<T[]>(false, sql, params);
  return { rows, ...state };
}

export function useFirst<T = unknown>(
  sql: MaybeRefOrGetter<string>,
  params?: Params,
) {
  const { data: row, ...state } = useRead<T | null>(true, sql, params);
  return { row, ...state };
}

export function useExec(sql: MaybeRefOrGetter<string>) {
  const action = new Action(owner());
  const { loading, error } = observe(action);
  return {
    loading,
    error,
    exec: (params?: SQLParams) => action.exec(toValue(sql), params),
  };
}
export function useTransaction() {
  const action = new Action(owner());
  const { loading, error } = observe(action);
  return { loading, error, transaction: action.transaction };
}
