<script lang="ts">
  import {
    provideSql,
    useDb,
    useQuery,
    useFirst,
    useExec,
    useTransaction,
  } from "web-sqlite-js/svelte";
  import {
    type Todo,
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

  provideSql("todos-svelte", { releases });
  const db = useDb();
  const list = useQuery<Todo>(all);
  const remaining = useFirst<{ count: number }>(count);
  const add = useExec<string>(insert);
  const rename = useExec<[string, number, number]>(renameSQL);
  const change = useExec((task: Todo, action: "toggle" | "delete") =>
    changeSQL(task, action),
  );
  const batch = useTransaction();
  let view = $state({ ...initial });
  const actions = taskActions((changes) => Object.assign(view, changes), {
    add, rename, change,
    transaction: batch.transaction,
    refresh: () => Promise.all([list.refresh(), remaining.refresh()]),
  });
  const rows = $derived($list.rows ?? []);
  const visible = $derived(matching(rows, view.filter));
  const busy = $derived($db.loading || $list.loading || $remaining.loading || view.saving);
  const readError = $derived($list.error ?? $remaining.error);
  const blocked = $derived(busy || !!$db.error || !!readError);
  const locked = $derived(blocked || !!view.editing || view.batch);

  function submit(mode: "add" | "batch" | Todo) {
    return (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
      event.preventDefault();
      if (!(mode === "add" ? locked : blocked)) void actions.submit(event.currentTarget, mode);
    };
  }

  let editor = $state<HTMLInputElement | HTMLTextAreaElement>();
  $effect(() => editor?.focus());

  function cancel() {
    if (!busy) Object.assign(view, { batch: false, editing: null, message: "" });
  }
</script>

<main class="tasks">
  <header>
    <h1>My tasks</h1>
    {#if $remaining.row}<span>{$remaining.row.count} remaining</span>{/if}
  </header>
  <form class="add" hidden={view.batch} onsubmit={submit("add")}>
    <input name="title" aria-label="New task" placeholder="Add a task" required readonly={locked} />
    <button disabled={locked}>Add</button>
  </form>
  {#if view.batch}
    <form class="add batch" onsubmit={submit("batch")}>
      <textarea bind:this={editor} name="title" rows="3" aria-label="Task titles" placeholder="One task per line"
        required readonly={busy} onkeydown={e => e.key === "Escape" && cancel()}></textarea>
      <button disabled={blocked}>Add tasks</button>
      <button type="button" disabled={busy} onclick={cancel}>Cancel</button>
    </form>
  {/if}
  <nav aria-label="Filter tasks">
    {#each filters as filter}
      <button type="button" aria-pressed={view.filter === filter}
        disabled={locked} onclick={() => view.filter = filter}>
        {filter} {matching(rows, filter).length}
      </button>
    {/each}
  </nav>
  <output aria-live="polite">
    {#if $db.error}
      Could not open your tasks. Reload the page to try again.
    {:else if readError}
      {view.message || "Couldn't read tasks. Retry to refresh the list."}
      <button type="button" disabled={busy} onclick={() => actions.retry()}>Retry</button>
    {:else}
      {busy ? "Loading…" : view.message}
    {/if}
  </output>
  <ul>
    {#each visible as task (task.id)}
      <li class={task.done ? "done" : ""}>
        {#if view.editing?.id === task.id}
          <form class="rename" onsubmit={submit(task)}>
            <input bind:this={editor} name="title" aria-label="Edit task" value={task.title}
              required readonly={busy} onkeydown={e => e.key === "Escape" && cancel()} />
            <button disabled={blocked}>Save</button>
            <button type="button" disabled={busy} onclick={cancel}>Cancel</button>
          </form>
        {:else}
          <label>
            <input type="checkbox" checked={!!task.done} disabled={locked} onchange={event => {
              event.currentTarget.checked = !!task.done;
              void actions.toggle(task);
            }} />
            <span>{task.title}</span>
          </label>
          <button class="edit" disabled={locked} onclick={() => Object.assign(view, { editing: task, message: "" })}>Edit</button>
          <button class="delete" disabled={locked} onclick={() => actions.remove([task])}>Delete</button>
        {/if}
      </li>
    {/each}
  </ul>
  {#if !visible.length && !blocked}
    <p class="empty">{rows.length ? "No tasks in this view." : "No tasks yet."}</p>
  {/if}
  <footer>
    {#if !view.batch}
      <button disabled={locked} onclick={() => Object.assign(view, { batch: true, message: "" })}>Batch add</button>
    {/if}
    {#if $remaining.row?.count}
      <button disabled={locked} onclick={() => actions.complete(matching(rows, "Active"))}>Complete all</button>
    {/if}
    {#if matching(rows, "Completed").length}
      <button disabled={locked} onclick={() => actions.remove(matching(rows, "Completed"))}>Clear completed</button>
    {/if}
  </footer>
  {#if view.removed.length}
    <div class="undo" role="status">
      {view.removed.length} {view.removed.length === 1 ? "task" : "tasks"} deleted
      <button disabled={locked} onclick={() => actions.undo(view.removed)}>Undo</button>
    </div>
  {/if}
</main>
