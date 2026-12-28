import { createSignal, Index } from "solid-js";
import { notes } from "./store";

export default function App() {
  const [rows, setRows] = createSignal<string[]>([]);
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal("");

  async function run(entry?: FormData) {
    setBusy(true);
    setError("");
    try {
      setRows(await notes(entry));
    } catch (reason) {
      setError(String(reason));
    } finally {
      setBusy(false);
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
        <input name="body" aria-label="Note" placeholder="Note" />
        <button disabled={busy()}>Save</button>
        <button disabled={busy()} type="button" onClick={() => run()}>
          Read notes
        </button>
      </form>
      <output>{error()}</output>
      <ol>
        <Index each={rows()}>{(text) => <li>{text()}</li>}</Index>
      </ol>
    </main>
  );
}
