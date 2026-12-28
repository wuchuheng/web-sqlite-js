<script lang="ts">
  import { notes } from "./store";

  let rows = $state<string[]>([]);
  let busy = $state(false);
  let error = $state("");

  async function run(entry?: FormData) {
    busy = true;
    error = "";
    try {
      rows = await notes(entry);
    } catch (reason) {
      error = String(reason);
    } finally {
      busy = false;
    }
  }
</script>

<main>
  <h1>Field notes</h1>
  <form onsubmit={(event) => {
    event.preventDefault();
    void run(new FormData(event.currentTarget));
  }}>
    <input name="body" aria-label="Note" placeholder="Note" />
    <button disabled={busy}>Save</button>
    <button disabled={busy} type="button" onclick={() => run()}>Read notes</button>
  </form>
  <output>{error}</output>
  <ol>{#each rows as text}<li>{text}</li>{/each}</ol>
</main>
