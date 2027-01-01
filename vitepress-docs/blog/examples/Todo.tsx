import { useState } from "react";
import { SqlProvider, useDb, useExec, useQuery } from "web-sqlite-js/react";

type Task = { id: number; title: string; done: number };

const releases = [
  {
    version: "1.0.0",
    migrationSQL: `CREATE TABLE tasks (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0, 1))
  )`,
  },
];

export default function App() {
  return (
    <SqlProvider db="my-todos" releases={releases}>
      <Tasks />
    </SqlProvider>
  );
}

function Tasks() {
  const db = useDb();
  const list = useQuery<Task>("SELECT id, title, done FROM tasks ORDER BY id");
  const add = useExec<string>("INSERT INTO tasks(title) VALUES (?)");
  const toggle = useExec<number>(
    "UPDATE tasks SET done = 1 - done WHERE id = ?",
  );
  const remove = useExec<number>("DELETE FROM tasks WHERE id = ?");
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const busy =
    saving || db.loading || list.loading || !!db.error || !!list.error;

  async function save(write: () => Promise<unknown>) {
    setSaving(true);
    setMessage("");
    try {
      await write();
      await list.refresh();
    } catch (error) {
      setMessage(String(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="tasks">
      <h1>My tasks</h1>
      <form
        className="add"
        onSubmit={(event) => {
          event.preventDefault();
          if (title.trim())
            void save(async () => {
              await add(title.trim());
              setTitle("");
            });
        }}
      >
        <input
          aria-label="New task"
          placeholder="Add a task"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          disabled={busy}
        />
        <button disabled={busy || !title.trim()}>Add</button>
      </form>
      <output>{db.error?.message ?? list.error?.message ?? message}</output>
      {list.rows?.length === 0 && <p className="empty">No tasks yet</p>}
      <ul>
        {list.rows?.map((task) => (
          <li key={task.id} className={task.done ? "done" : ""}>
            <label>
              <input
                type="checkbox"
                checked={!!task.done}
                disabled={busy}
                onChange={() => void save(() => toggle(task.id))}
              />
              <span>{task.title}</span>
            </label>
            <button
              className="delete"
              disabled={busy}
              onClick={() => void save(() => remove(task.id))}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
