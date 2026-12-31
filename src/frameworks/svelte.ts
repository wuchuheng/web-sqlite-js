import { getContext, onDestroy, onMount, setContext } from "svelte";
import { derived, readable, writable, type Readable } from "svelte/store";
import type { OpenDBOptions, SQLParams } from "../types/DB.js";
import {
  createWriter,
  type Input as WriteInput,
  type UseExec,
} from "./write.js";
import { Connection } from "./connection.js";
import { Action, Query } from "./state.js";
import { notify, type Status } from "./store.js";

const key = Symbol("Web SQLite");
export function provideSql(name: string, options?: OpenDBOptions) {
  const owner = new Connection(name, options);
  setContext(key, owner);
  onMount(owner.mount);
}
function owner() {
  const db = getContext<Connection | undefined>(key);
  if (!db) throw new Error("Call provideSql(name) in a parent component.");
  return db;
}
type Input<T> = T | Readable<T>;
function store<T>(source: Input<T>): Readable<T> {
  if (
    source &&
    typeof source === "object" &&
    "subscribe" in source &&
    typeof source.subscribe === "function"
  )
    return source as Readable<T>;
  return readable(source as T);
}
function output<T>(initial: T) {
  const result = writable(initial);
  // A throw inside Svelte's shared queue would block even unrelated stores.
  const subscribe: Readable<T>["subscribe"] = (run, invalidate) =>
    result.subscribe(
      (value) => notify(() => run(value)),
      invalidate && (() => notify(invalidate)),
    );
  return { subscribe, set: result.set };
}
function useRead<T, S extends Status>(
  sql: Input<string>,
  params: Input<SQLParams> | undefined,
  first: boolean,
  select: (data: T | undefined, status: Status) => S,
) {
  const read = new Query<T>(owner(), first);
  const inputs = derived([store(sql), store(params)], ([text, values]) => ({
    text,
    values,
  }));
  onDestroy(inputs.subscribe(({ text, values }) => read.set(text, values)));
  function snapshot() {
    const { data, ...status } = read.snapshot();
    return select(data, status);
  }
  const result = output(snapshot());
  onDestroy(read.subscribe(() => result.set(snapshot())));
  return { subscribe: result.subscribe, refresh: read.refresh };
}
export function useQuery<T = unknown>(
  sql: Input<string>,
  params?: Input<SQLParams>,
) {
  return useRead(sql, params, false, (rows: T[] | undefined, status) => ({
    ...status,
    rows,
  }));
}
export function useFirst<T = unknown>(
  sql: Input<string>,
  params?: Input<SQLParams>,
) {
  return useRead(sql, params, true, (row: T | null | undefined, status) => ({
    ...status,
    row,
  }));
}
export function useDb() {
  const db = owner();
  const result = output(db.snapshot());
  onDestroy(db.subscribe(() => result.set(db.snapshot())));
  return { subscribe: result.subscribe };
}

export const useExec: UseExec = <Args extends unknown[]>(
  input: WriteInput<Args>,
) => {
  const write = createWriter(owner());
  onDestroy(write.mount());
  return write.bind(input);
};

export function useTransaction() {
  const action = new Action(owner());
  const result = output(action.snapshot());
  onDestroy(action.subscribe(() => result.set(action.snapshot())));
  return { subscribe: result.subscribe, transaction: action.transaction };
}
