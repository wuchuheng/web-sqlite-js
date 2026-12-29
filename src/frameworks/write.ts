import type { ExecResult, SQLParams, SqlValue } from "../types/DB.js";
import type { Connection } from "./connection.js";

type Statement = { sql: string; params?: SQLParams };
type Write<Args extends unknown[]> = (...args: Args) => Promise<ExecResult>;
export type Input<Args extends unknown[]> =
  | string
  | ((...args: Args) => string | Statement);

export interface UseExec<SQL = string> {
  <T extends SqlValue | SqlValue[] = []>(
    sql: SQL,
  ): Write<[T] extends [SqlValue[]] ? T : [T]>;
  <Args extends unknown[]>(build: (...args: Args) => Statement): Write<Args>;
}

// The component owns the callback, while the provider can outlive that component.
export function createWriter(owner: Connection) {
  let active = false;
  return {
    mount() {
      active = true;
      return () => {
        active = false;
      };
    },
    bind<Args extends unknown[]>(input: Input<Args>): Write<Args> {
      return async (...args) => {
        if (!active) throw new Error("Action is not active");
        const { error } = owner.snapshot();
        if (error) throw error;
        const statement = typeof input === "function" ? input(...args) : input;
        if (typeof statement === "string")
          return owner.exec(
            statement,
            args.length ? (args as SqlValue[]) : undefined,
          );
        return owner.exec(statement.sql, statement.params);
      };
    },
  };
}
