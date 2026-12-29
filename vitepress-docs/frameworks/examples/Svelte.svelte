<script lang="ts">
  import {
    provideSql,
    useDb,
    useQuery,
    useFirst,
    useExec,
    useTransaction,
  } from "web-sqlite-js/svelte";
  import { type Todo, releases, all, newest, insert, titles, explain } from "./todos";

  provideSql("todos-svelte", { releases });
  const db = useDb();
  const list = useQuery<Todo>(all);
  const latest = useFirst<Todo>(newest);
  const add = useExec<string>(insert);
  const batch = useTransaction();
  let saving = $state(false);
  let error = $state("");
  const busy = $derived($db.loading || $list.loading || $latest.loading || saving);
  const readError = $derived($db.error ?? $list.error ?? $latest.error);

  async function run(form?: HTMLFormElement) {
    error = "";
    try {
      if (form) {
        const tasks = titles(form);
        saving = true;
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
      error = explain(reason);
    } finally {
      saving = false;
    }
  }
</script>

<main>
  <h1>Todo list</h1>
  <form onsubmit={(event) => {
    event.preventDefault();
    void run(event.currentTarget);
  }}>
    <input name="title" aria-label="Tasks" placeholder="Pack, Find map" required disabled={busy} />
    <button disabled={busy || !!readError}>Add</button>
    <button type="button" disabled={busy} onclick={() => run()}>Refresh</button>
  </form>
  <output>{busy ? "Loading…" : readError?.message ?? error}</output>
  <p>Latest: {$latest.row?.title ?? "—"}</p>
  <ol>
    {#each $list.rows ?? [] as task (task.id)}
      <li>{task.title}</li>
    {/each}
  </ol>
</main>
