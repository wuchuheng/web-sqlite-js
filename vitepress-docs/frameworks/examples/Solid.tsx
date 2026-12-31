import { createSignal, For, Show } from "solid-js";
import {
  SqlProvider,
  useDb,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/solid";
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
    <SqlProvider db="todos-solid" releases={releases}>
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
  const [view, setView] = createSignal(initial);
  const patch = (changes: Partial<View>) =>
    setView((v) => ({ ...v, ...changes }));
  const actions = taskActions(patch, {
    add,
    rename,
    change,
    transaction: batch.transaction,
    refresh: () => Promise.all([list.refresh(), remaining.refresh()]),
  });
  const rows = () => list.rows() ?? [];
  const visible = () => matching(rows(), view().filter);
  const busy = () =>
    db.loading() || list.loading() || remaining.loading() || view().saving;
  const readError = () => list.error() ?? remaining.error();
  const blocked = () => busy() || !!db.error() || !!readError();
  const locked = () => blocked() || !!view().editing || view().batch;
  const focus = (element: HTMLElement) => queueMicrotask(() => element.focus());

  function cancel() {
    if (!busy()) patch({ editing: null, batch: false, message: "" });
  }

  return (
    <main class="tasks">
      <header>
        <h1>My tasks</h1>
        <Show when={remaining.row()}>
          {(row) => <span>{row().count} remaining</span>}
        </Show>
      </header>
      <form
        class="add"
        hidden={view().batch}
        onSubmit={(event) => {
          event.preventDefault();
          if (!locked()) void actions.submit(event.currentTarget, "add");
        }}
      >
        <input
          name="title"
          aria-label="New task"
          placeholder="Add a task"
          required
          readOnly={locked()}
        />
        <button disabled={locked()}>Add</button>
      </form>
      <Show when={view().batch}>
        <form
          class="add batch"
          onSubmit={(event) => {
            event.preventDefault();
            if (!blocked()) void actions.submit(event.currentTarget, "batch");
          }}
        >
          <textarea
            ref={focus}
            name="title"
            rows="3"
            aria-label="Task titles"
            placeholder="One task per line"
            required
            readOnly={busy()}
            onKeyDown={(event) => {
              if (event.key === "Escape") cancel();
            }}
          />
          <button disabled={blocked()}>Add tasks</button>
          <button type="button" disabled={busy()} onClick={cancel}>
            Cancel
          </button>
        </form>
      </Show>
      <nav aria-label="Filter tasks">
        <For each={filters}>
          {(filter) => (
            <button
              type="button"
              aria-pressed={view().filter === filter}
              disabled={locked()}
              onClick={() => patch({ filter })}
            >
              {filter} {matching(rows(), filter).length}
            </button>
          )}
        </For>
      </nav>
      <output aria-live="polite">
        {db.error() ? (
          "Could not open your tasks. Reload the page to try again."
        ) : readError() ? (
          <>
            {view().message ||
              "Couldn't read tasks. Retry to refresh the list."}
            <button
              type="button"
              disabled={busy()}
              onClick={() => actions.retry()}
            >
              Retry
            </button>
          </>
        ) : busy() ? (
          "Loading…"
        ) : (
          view().message
        )}
      </output>
      <ul>
        <For each={visible()}>
          {(task) => (
            <li classList={{ done: !!task.done }}>
              {view().editing?.id === task.id ? (
                <form
                  class="rename"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!blocked())
                      void actions.submit(event.currentTarget, task);
                  }}
                >
                  <input
                    ref={focus}
                    name="title"
                    aria-label="Edit task"
                    value={task.title}
                    required
                    readOnly={busy()}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") cancel();
                    }}
                  />
                  <button disabled={blocked()}>Save</button>
                  <button type="button" disabled={busy()} onClick={cancel}>
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!task.done}
                      disabled={locked()}
                      onChange={(event) => {
                        event.currentTarget.checked = !!task.done;
                        void actions.toggle(task);
                      }}
                    />
                    <span>{task.title}</span>
                  </label>
                  <button
                    class="edit"
                    disabled={locked()}
                    onClick={() => patch({ editing: task, message: "" })}
                  >
                    Edit
                  </button>
                  <button
                    class="delete"
                    disabled={locked()}
                    onClick={() => actions.remove([task])}
                  >
                    Delete
                  </button>
                </>
              )}
            </li>
          )}
        </For>
      </ul>
      <Show when={!visible().length && !blocked()}>
        <p class="empty">
          {rows().length ? "No tasks in this view." : "No tasks yet."}
        </p>
      </Show>
      <footer>
        <Show when={!view().batch}>
          <button
            disabled={locked()}
            onClick={() => patch({ batch: true, message: "" })}
          >
            Batch add
          </button>
        </Show>
        <Show when={remaining.row()?.count}>
          <button
            disabled={locked()}
            onClick={() => actions.complete(matching(rows(), "Active"))}
          >
            Complete all
          </button>
        </Show>
        <Show when={matching(rows(), "Completed").length}>
          <button
            disabled={locked()}
            onClick={() => actions.remove(matching(rows(), "Completed"))}
          >
            Clear completed
          </button>
        </Show>
      </footer>
      <Show when={view().removed.length}>
        <div class="undo" role="status">
          {view().removed.length}{" "}
          {view().removed.length === 1 ? "task" : "tasks"} deleted
          <button
            disabled={locked()}
            onClick={() => actions.undo(view().removed)}
          >
            Undo
          </button>
        </div>
      </Show>
    </main>
  );
}
