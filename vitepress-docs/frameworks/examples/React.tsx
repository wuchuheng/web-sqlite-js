"use client";

import { useState } from "react";
import {
  SqlProvider,
  useDb,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/react";
import {
  type Todo,
  type View,
  releases,
  all,
  count,
  insert,
  renameSQL,
  changeSQL,
  initial,
  filters,
  matching,
  taskActions,
} from "./todos";

export default function App() {
  return (
    <SqlProvider db="todos-react" releases={releases}>
      <Tasks />
    </SqlProvider>
  );
}

function Tasks() {
  const db = useDb();
  const list = useQuery<Todo>(all);
  const remaining = useFirst<{ count: number }>(count);
  const add = useExec<string>(insert);
  const rename = useExec<[string, number, number]>(renameSQL);
  const change = useExec((task: Todo, action: "toggle" | "delete") =>
    changeSQL(task, action),
  );
  const batch = useTransaction();
  const [view, setView] = useState(initial);
  function patch(changes: Partial<View>) {
    setView((current) => ({ ...current, ...changes }));
  }
  const actions = taskActions(patch, {
    add,
    rename,
    change,
    transaction: batch.transaction,
    refresh: () => Promise.all([list.refresh(), remaining.refresh()]),
  });

  const rows = list.rows ?? [];
  const visible = matching(rows, view.filter);
  const busy = db.loading || list.loading || remaining.loading || view.saving;
  const readError = list.error ?? remaining.error;
  const blocked = busy || !!db.error || !!readError;
  const locked = blocked || !!view.editing || view.batch;

  return (
    <main className="tasks">
      <header>
        <h1>My tasks</h1>
        {remaining.row && <span>{remaining.row.count} remaining</span>}
      </header>
      <form
        className="add"
        hidden={view.batch}
        onSubmit={(e) => {
          e.preventDefault();
          if (!locked) void actions.submit(e.currentTarget, "add");
        }}
      >
        <input
          name="title"
          aria-label="New task"
          placeholder="Add a task"
          required
          readOnly={locked}
        />
        <button disabled={locked}>Add</button>
      </form>
      {view.batch && (
        <form
          className="add batch"
          onSubmit={(e) => {
            e.preventDefault();
            if (!blocked) void actions.submit(e.currentTarget, "batch");
          }}
        >
          <textarea
            name="title"
            aria-label="Task titles"
            rows={3}
            placeholder="One task per line"
            autoFocus
            required
            readOnly={busy}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !busy)
                patch({ batch: false, message: "" });
            }}
          />
          <button disabled={blocked}>Add tasks</button>
          <button
            type="button"
            disabled={busy}
            onClick={() => patch({ batch: false, message: "" })}
          >
            Cancel
          </button>
        </form>
      )}
      <nav aria-label="Filter tasks">
        {filters.map((filter) => (
          <button
            key={filter}
            aria-pressed={view.filter === filter}
            disabled={locked}
            onClick={() => patch({ filter })}
          >
            {filter} {matching(rows, filter).length}
          </button>
        ))}
      </nav>
      <output aria-live="polite">
        {db.error ? (
          "Could not open your tasks. Reload the page to try again."
        ) : readError ? (
          <>
            {view.message || "Couldn't read tasks. Retry to refresh the list."}{" "}
            <button disabled={busy} onClick={actions.retry}>
              Retry
            </button>
          </>
        ) : busy ? (
          "Loading…"
        ) : (
          view.message
        )}
      </output>
      <ul>
        {visible.map((task) => (
          <li key={task.id} className={task.done ? "done" : ""}>
            {view.editing?.id === task.id ? (
              <form
                className="rename"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!blocked) void actions.submit(e.currentTarget, task);
                }}
              >
                <input
                  name="title"
                  aria-label="Edit task"
                  defaultValue={task.title}
                  autoFocus
                  required
                  readOnly={busy}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && !busy)
                      patch({ editing: null, message: "" });
                  }}
                />
                <button disabled={blocked}>Save</button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => patch({ editing: null, message: "" })}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={!!task.done}
                    disabled={locked}
                    onChange={() => actions.toggle(task)}
                  />
                  <span>{task.title}</span>
                </label>
                <button
                  className="edit"
                  disabled={locked}
                  onClick={() => patch({ editing: task, message: "" })}
                >
                  Edit
                </button>
                <button
                  className="delete"
                  disabled={locked}
                  onClick={() => actions.remove([task])}
                >
                  Delete
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      {!visible.length && !blocked && (
        <p className="empty">
          {rows.length ? "No tasks in this view." : "No tasks yet."}
        </p>
      )}
      <footer>
        {!view.batch && (
          <button
            disabled={locked}
            onClick={() => patch({ batch: true, message: "" })}
          >
            Batch add
          </button>
        )}
        {!!remaining.row?.count && (
          <button
            disabled={locked}
            onClick={() => actions.complete(matching(rows, "Active"))}
          >
            Complete all
          </button>
        )}
        {!!matching(rows, "Completed").length && (
          <button
            disabled={locked}
            onClick={() => actions.remove(matching(rows, "Completed"))}
          >
            Clear completed
          </button>
        )}
      </footer>
      {!!view.removed.length && (
        <div className="undo" role="status">
          {view.removed.length} {view.removed.length === 1 ? "task" : "tasks"}{" "}
          deleted
          <button disabled={locked} onClick={() => actions.undo(view.removed)}>
            Undo
          </button>
        </div>
      )}
    </main>
  );
}
