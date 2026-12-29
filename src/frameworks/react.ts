import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type ReactElement,
} from "react";
import type { OpenDBOptions, SQLParams } from "../types/DB.js";
import { createWriter, type Input, type UseExec } from "./write.js";
import { Connection } from "./connection.js";
import { Action, Query } from "./state.js";

const Context = createContext<Connection | null>(null);
export function SqlProvider({
  db,
  children,
  releases,
  debug,
}: OpenDBOptions & { db: string; children?: ReactNode }): ReactElement {
  // Inline release arrays with unchanged contents must not reopen the database.
  const config = JSON.stringify({ releases, debug });
  const owner = useMemo(
    () => new Connection(db, JSON.parse(config)),
    [db, config],
  );
  useEffect(owner.mount, [owner]);
  return createElement(Context.Provider, { value: owner }, children);
}

function useOwner() {
  const owner = useContext(Context);
  if (!owner) throw new Error("Wrap this component in <SqlProvider>.");
  return owner;
}

function useRead<T>(first: boolean, sql: string, params?: SQLParams) {
  const owner = useOwner();
  function prepare() {
    const query = new Query<T>(owner, first);
    query.set(sql, params);
    return { owner, query };
  }
  const [current, replace] = useState(prepare);
  let { query } = current;
  if (current.owner !== owner || !query.matches(sql, params)) {
    const next = prepare();
    replace(next);
    query = next.query;
  }
  const state = useSyncExternalStore(
    query.subscribe,
    query.snapshot,
    query.snapshot,
  );
  return { ...state, refresh: query.refresh };
}

export function useQuery<T = unknown>(sql: string, params?: SQLParams) {
  const { data: rows, ...state } = useRead<T[]>(false, sql, params);
  return { rows, ...state };
}
export function useFirst<T = unknown>(sql: string, params?: SQLParams) {
  const { data: row, ...state } = useRead<T | null>(true, sql, params);
  return { row, ...state };
}
export function useDb() {
  const owner = useOwner();
  return useSyncExternalStore(owner.subscribe, owner.snapshot, owner.snapshot);
}

export const useExec: UseExec = <Args extends unknown[]>(
  input: Input<Args>,
) => {
  const owner = useOwner();
  const write = useMemo(() => createWriter(owner), [owner]);
  useEffect(write.mount, [write]);
  return useMemo(() => write.bind(input), [write, input]);
};

export function useTransaction() {
  const owner = useOwner();
  const action = useMemo(() => new Action(owner), [owner]);
  const state = useSyncExternalStore(
    action.subscribe,
    action.snapshot,
    action.snapshot,
  );
  return { ...state, transaction: action.transaction };
}
