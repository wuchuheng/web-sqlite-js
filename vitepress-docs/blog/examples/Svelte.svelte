<script lang="ts">
  import { provideSql, useDb, useQuery, useTransaction } from "web-sqlite-js/svelte";
  import { database, releases, select, insert, createBook } from "./store";

  provideSql(database, { releases });
  const db = useDb();
  const list = useQuery<{ body: string }>(select);
  const batch = useTransaction();
  let pending = $state(false);
  const busy = $derived($db.loading || !!$db.error || $list.loading || pending);
  let error = $state("");

  async function run(entry?: FormData) {
    error = "";
    pending = true;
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
      error = String(reason);
    } finally {
      pending = false;
    }
  }
</script>

<main>
  <h1>Field notes</h1>
  <form onsubmit={(event) => {
    event.preventDefault();
    void run(new FormData(event.currentTarget));
  }}>
    <input name="book" aria-label="Notebook" placeholder="Notebook" />
    <input name="body" aria-label="Note" placeholder="Note" />
    <button disabled={busy || !!$list.error}>Save</button>
    <button disabled={busy} type="button" onclick={() => run()}>Read notes</button>
  </form>
  <output>{$db.error?.message ?? $list.error?.message ?? error}</output>
  <ol>{#each $list.rows ?? [] as text}<li>{text.body}</li>{/each}</ol>
</main>
