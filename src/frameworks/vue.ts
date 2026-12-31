import {
  computed,
  inject,
  proxyRefs,
  isRef,
  type Ref,
  onScopeDispose,
  shallowRef,
  toValue,
  watchEffect,
  type InjectionKey,
  type MaybeRefOrGetter,
  type Plugin,
} from "vue";
import type { OpenDBOptions, SQLParams } from "../types/DB.js";
import { createWriter, type Input, type UseExec } from "./write.js";
import { Connection } from "./connection.js";
import { Action, Query } from "./state.js";
import type { Status, Store } from "./store.js";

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
function observe<T extends Status>(store: Store<T>) {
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
  return proxyRefs({ rows, ...state } as const);
}

export function useFirst<T = unknown>(
  sql: MaybeRefOrGetter<string>,
  params?: Params,
) {
  const { data: row, ...state } = useRead<T | null>(true, sql, params);
  return proxyRefs({ row, ...state } as const);
}

export function useDb() {
  const { snapshot, loading, error } = observe(owner());
  const sqlite = computed(() => snapshot.value.sqlite);
  return proxyRefs({ sqlite, loading, error } as const);
}

export const useExec: UseExec<MaybeRefOrGetter<string>> = <
  Args extends unknown[],
>(
  input: Input<Args> | Ref<string>,
) => {
  const write = createWriter(owner());
  onScopeDispose(write.mount());
  return write.bind(isRef(input) ? () => input.value : input);
};

export function useTransaction() {
  const action = new Action(owner());
  const { loading, error } = observe(action);
  return proxyRefs({
    loading,
    error,
    transaction: action.transaction,
  } as const);
}
