import {
  createContext,
  createComponent,
  createEffect,
  createSignal,
  onCleanup,
  onMount,
  useContext,
  type JSX,
} from "solid-js";
import type { OpenDBOptions, SQLParams } from "../types/DB.js";
import { Connection } from "./connection.js";
import { Action, Query, type Status } from "./state.js";

const Context = createContext<Connection>();
export function SqlProvider(
  props: OpenDBOptions & { db: string; children?: JSX.Element },
) {
  const owner = new Connection(props.db, {
    releases: props.releases,
    debug: props.debug,
  });
  onMount(() => onCleanup(owner.mount()));
  return createComponent(Context.Provider, {
    value: owner,
    get children() {
      return props.children;
    },
  });
}
function owner() {
  const db = useContext(Context);
  if (!db) throw new Error("Wrap this component in <SqlProvider>.");
  return db;
}
function observe<T extends Status>(store: {
  snapshot: () => T;
  subscribe: (cb: () => void) => () => void;
}) {
  const [snapshot, set] = createSignal(store.snapshot());
  onCleanup(store.subscribe(() => set(() => store.snapshot())));
  return {
    snapshot,
    loading: () => snapshot().loading,
    error: () => snapshot().error,
  };
}
type SQL = string | (() => string);
type Params = SQLParams | (() => SQLParams);
function useRead<T>(first: boolean, sql: SQL, params?: Params) {
  const read = new Query<T>(owner(), first);
  const { snapshot, loading, error } = observe(read);
  createEffect(() =>
    read.set(
      typeof sql === "function" ? sql() : sql,
      typeof params === "function" ? params() : params,
    ),
  );
  return { data: () => snapshot().data, loading, error, refresh: read.refresh };
}
export function useQuery<T = unknown>(sql: SQL, params?: Params) {
  const { data: rows, ...state } = useRead<T[]>(false, sql, params);
  return { rows, ...state };
}
export function useFirst<T = unknown>(sql: SQL, params?: Params) {
  const { data: row, ...state } = useRead<T | null>(true, sql, params);
  return { row, ...state };
}
export function useExec(sql: string) {
  const action = new Action(owner());
  const { loading, error } = observe(action);
  return {
    loading,
    error,
    exec: (params?: SQLParams) => action.exec(sql, params),
  };
}
export function useTransaction() {
  const action = new Action(owner());
  const { loading, error } = observe(action);
  return { loading, error, transaction: action.transaction };
}
