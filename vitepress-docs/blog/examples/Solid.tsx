import { createSignal, Index } from "solid-js";
import {
  SqlProvider,
  useDb,
  useQuery,
  useTransaction,
} from "web-sqlite-js/solid";
import { database, releases, select, insert, createBook } from "./store";

export default function App() {
  return (
    <SqlProvider db={database} releases={releases}>
      <Notes />
    </SqlProvider>
  );
}

function Notes() {
  const db = useDb();
  const list = useQuery<{ body: string }>(select);
  const batch = useTransaction();
  const [pending, setPending] = createSignal(false);
  const busy = () =>
    db.loading() || !!db.error() || list.loading() || pending();
  const [error, setError] = createSignal("");

  async function run(entry?: FormData) {
    setError("");
    setPending(true);
    try {
      if (entry) {
        const name = String(entry.get("book") ?? "").trim();
        const body = String(entry.get("body") ?? "");
        await batch.transaction(async (tx) => {
          await tx.exec(createBook, [name]);
          await tx.exec(insert, [body, name]);
        });
      }
      await list.refresh();
    } catch (reason) {
      setError(String(reason));
    } finally {
      setPending(false);
    }
  }

  return (
    <main>
      <h1>Field notes</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void run(new FormData(event.currentTarget));
        }}
      >
        <input name="book" aria-label="Notebook" placeholder="Notebook" />
        <input name="body" aria-label="Note" placeholder="Note" />
        <button disabled={busy() || !!list.error()}>Save</button>
        <button disabled={busy()} type="button" onClick={() => run()}>
          Read notes
        </button>
      </form>
      <output>{db.error()?.message ?? list.error()?.message ?? error()}</output>
      <ol>
        <Index each={list.rows()}>{(text) => <li>{text().body}</li>}</Index>
      </ol>
    </main>
  );
}
