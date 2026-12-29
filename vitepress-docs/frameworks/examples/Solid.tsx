import { createSignal, For } from "solid-js";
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
  releases,
  all,
  newest,
  insert,
  titles,
  explain,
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
  const latest = useFirst<Todo>(newest);
  const add = useExec<string>(insert);
  const batch = useTransaction();
  const [saving, setSaving] = createSignal(false);
  const [error, setError] = createSignal("");
  const busy = () =>
    db.loading() || list.loading() || latest.loading() || saving();
  const readError = () => db.error() ?? list.error() ?? latest.error();

  async function run(form?: HTMLFormElement) {
    setError("");
    try {
      if (form) {
        const tasks = titles(form);
        setSaving(true);
        if (tasks.length === 1) await add(tasks[0]);
        else {
          await batch.transaction(async (tx) => {
            for (const task of tasks) await tx.exec(insert, [task]);
          });
        }
        form.reset();
      }
      await Promise.all([list.refresh(), latest.refresh()]);
    } catch (reason) {
      setError(explain(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <h1>Todo list</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void run(event.currentTarget);
        }}
      >
        <input
          name="title"
          aria-label="Tasks"
          placeholder="Pack, Find map"
          required
          disabled={busy()}
        />
        <button disabled={busy() || !!readError()}>Add</button>
        <button type="button" disabled={busy()} onClick={() => run()}>
          Refresh
        </button>
      </form>
      <output>{busy() ? "Loading…" : (readError()?.message ?? error())}</output>
      <p>Latest: {latest.row()?.title ?? "—"}</p>
      <ol>
        <For each={list.rows()}>{(task) => <li>{task.title}</li>}</For>
      </ol>
    </main>
  );
}
