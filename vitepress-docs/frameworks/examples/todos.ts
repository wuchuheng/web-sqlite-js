import type { openDB } from "web-sqlite-js";

export type Todo = {
  id: number;
  title: string;
  done: number;
  revision: number;
};

// Keep the first release unchanged so existing lists upgrade in place.
export const releases = [
  {
    version: "1.0.0",
    migrationSQL: `CREATE TABLE todos (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL UNIQUE CHECK(length(title) > 0)
    )`,
  },
  {
    version: "1.1.0",
    migrationSQL: `CREATE TABLE next_todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL CHECK(length(trim(title)) > 0),
      done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0, 1)),
      revision INTEGER NOT NULL DEFAULT 0
    );
    INSERT INTO next_todos(id, title) SELECT id, title FROM todos;
    DROP TABLE todos;
    ALTER TABLE next_todos RENAME TO todos;`,
  },
];

export const all = "SELECT id, title, done, revision FROM todos ORDER BY id";
export const count = "SELECT COUNT(*) AS count FROM todos WHERE done = 0";
export const insert = "INSERT INTO todos(title) VALUES (?)";
export const renameSQL = `UPDATE todos SET title = ?, revision = revision + 1
  WHERE id = ? AND revision = ?`;

export function changeSQL(task: Todo, action: "toggle" | "delete") {
  return {
    sql:
      action === "toggle"
        ? `UPDATE todos SET done = 1 - done, revision = revision + 1
         WHERE id = ? AND revision = ?`
        : "DELETE FROM todos WHERE id = ? AND revision = ?",
    params: [task.id, task.revision],
  };
}

export const filters = ["All", "Active", "Completed"] as const;
type Filter = (typeof filters)[number];
export function matching(rows: Todo[], filter: Filter) {
  if (filter === "All") return rows;
  return rows.filter((row) => row.done === Number(filter === "Completed"));
}

export type View = {
  filter: Filter;
  batch: boolean;
  editing: Todo | null;
  removed: Todo[];
  saving: boolean;
  message: string;
};
export const initial: View = {
  filter: "All",
  batch: false,
  editing: null,
  removed: [],
  saving: false,
  message: "",
};

type DB = Awaited<ReturnType<typeof openDB>>;
type Result = Awaited<ReturnType<DB["exec"]>>;
type Operations = {
  add: (title: string) => Promise<Result>;
  rename: (title: string, id: number, revision: number) => Promise<Result>;
  change: (task: Todo, action: "toggle" | "delete") => Promise<Result>;
  transaction: DB["transaction"];
  refresh: () => Promise<unknown>;
};

export function taskActions(
  patch: (changes: Partial<View>) => void,
  { add, rename, change, transaction, refresh }: Operations,
) {
  const stale = new Error(
    "This list changed elsewhere. Review the updated tasks.",
  );
  function check(result: Result) {
    if (Number(result.changes) !== 1) throw stale;
  }

  // A failed read after a commit must never repeat the write.
  async function run(write?: () => Promise<void>) {
    patch({ saving: true, message: "" });
    let saved = false;
    try {
      if (write) {
        try {
          await write();
          saved = true;
        } catch (reason) {
          if (reason !== stale) {
            patch({
              message: "Could not save. Check your storage and try again.",
            });
            return;
          }
          patch({ editing: null, message: stale.message });
        }
      }
      try {
        await refresh();
      } catch {
        patch({
          message: saved
            ? "Saved. Retry to load the updated list."
            : "Could not load tasks.",
        });
      }
    } finally {
      patch({ saving: false });
    }
  }

  function submit(form: HTMLFormElement, mode: "add" | "batch" | Todo) {
    const field = form.elements.namedItem("title");
    if (
      !(
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement
      )
    )
      return;
    const draft = field.value;
    const text = draft.trim();
    if (!text) {
      patch({ message: "Enter a task title." });
      field.focus();
      return;
    }
    return run(async () => {
      if (mode === "batch") {
        const lines = text
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        await transaction(async (tx) => {
          for (const line of lines) await tx.exec(insert, [line]);
        });
        patch({ batch: false, filter: "All" });
      } else if (mode === "add") {
        await add(text);
        patch({ filter: "All" });
        if (field.value === draft) field.value = "";
        field.focus();
      } else {
        check(await rename(text, mode.id, mode.revision));
        patch({ editing: null });
      }
    });
  }

  function update(tasks: Todo[], action: "toggle" | "delete") {
    return run(async () => {
      if (tasks.length === 1) check(await change(tasks[0], action));
      else
        await transaction(async (tx) => {
          for (const task of tasks) {
            const { sql, params } = changeSQL(task, action);
            check(await tx.exec(sql, params));
          }
        });
      if (action === "delete") patch({ removed: tasks });
    });
  }

  return {
    submit,
    toggle: (task: Todo) => update([task], "toggle"),
    complete: (active: Todo[]) => update(active, "toggle"),
    remove: (tasks: Todo[]) => update(tasks, "delete"),
    undo: (tasks: Todo[]) =>
      run(async () => {
        await transaction(async (tx) => {
          for (const task of tasks)
            await tx.exec(
              "INSERT INTO todos(id, title, done, revision) VALUES (?, ?, ?, ?)",
              [task.id, task.title, task.done, task.revision + 1],
            );
        });
        patch({ removed: [], filter: "All" });
      }),
    retry: () => run(),
  };
}
