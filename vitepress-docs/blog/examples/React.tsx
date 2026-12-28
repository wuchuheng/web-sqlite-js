import { useState } from "react";
import { notes } from "./store";

export default function App() {
  const [rows, setRows] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
        <button disabled={busy}>Save</button>
        <button disabled={busy} type="button" onClick={() => run()}>
          Read notes
        </button>
      </form>
      <output>{error}</output>
      <ol>
        {rows.map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ol>
    </main>
  );
}
