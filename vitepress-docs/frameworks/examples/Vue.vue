<script setup lang="ts">
import { computed, reactive } from "vue";
import {
  useDb,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/vue";
import {
  type Todo,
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

const db = useDb();
const list = useQuery<Todo>(all);
const remaining = useFirst<{ count: number }>(count);
const add = useExec<string>(insert);
const rename = useExec<[string, number, number]>(renameSQL);
const change = useExec((task: Todo, action: "toggle" | "delete") =>
  changeSQL(task, action),
);
const batch = useTransaction();
const view = reactive({ ...initial });
const actions = taskActions((changes) => Object.assign(view, changes), {
  add,
  rename,
  change,
  transaction: batch.transaction,
  refresh: () => Promise.all([list.refresh(), remaining.refresh()]),
});

const rows = computed(() => list.rows ?? []);
const visible = computed(() => matching(rows.value, view.filter));
const busy = computed(
  () => db.loading || list.loading || remaining.loading || view.saving,
);
const readError = computed(() => list.error ?? remaining.error);
const blocked = computed(() => busy.value || !!db.error || !!readError.value);
const locked = computed(() => blocked.value || !!view.editing || view.batch);
const vFocus = { mounted: (element: HTMLElement) => element.focus() };

function submit(event: Event, mode: "add" | "batch" | Todo) {
  if (mode === "add" ? locked.value : blocked.value) return;
  void actions.submit(event.currentTarget as HTMLFormElement, mode);
}

function cancel() {
  if (!busy.value)
    Object.assign(view, { editing: null, batch: false, message: "" });
}

function toggle(event: Event, task: Todo) {
  (event.currentTarget as HTMLInputElement).checked = !!task.done;
  void actions.toggle(task);
}
</script>

<template>
  <main class="tasks">
    <header>
      <h1>My tasks</h1>
      <span v-if="remaining.row">{{ remaining.row.count }} remaining</span>
    </header>
    <form
      class="add"
      :hidden="view.batch"
      @submit.prevent="submit($event, 'add')"
    >
      <input
        name="title"
        aria-label="New task"
        placeholder="Add a task"
        required
        :readonly="locked"
      />
      <button :disabled="locked">Add</button>
    </form>
    <form
      v-if="view.batch"
      class="add batch"
      @submit.prevent="submit($event, 'batch')"
    >
      <textarea
        v-focus
        name="title"
        rows="3"
        aria-label="Task titles"
        placeholder="One task per line"
        required
        :readonly="busy"
        @keydown.esc="cancel"
      ></textarea>
      <button :disabled="blocked">Add tasks</button>
      <button type="button" :disabled="busy" @click="cancel">Cancel</button>
    </form>
    <nav aria-label="Filter tasks">
      <button
        v-for="filter in filters"
        :key="filter"
        type="button"
        :aria-pressed="view.filter === filter"
        :disabled="locked"
        @click="view.filter = filter"
      >
        {{ filter }} {{ matching(rows, filter).length }}
      </button>
    </nav>
    <output aria-live="polite">
      <template v-if="db.error"
        >Could not open your tasks. Reload the page to try again.</template
      >
      <template v-else-if="readError">
        {{ view.message || "Couldn't read tasks. Retry to refresh the list." }}
        <button type="button" :disabled="busy" @click="actions.retry()">
          Retry
        </button>
      </template>
      <template v-else>{{ busy ? "Loading…" : view.message }}</template>
    </output>
    <ul>
      <li v-for="task in visible" :key="task.id" :class="{ done: task.done }">
        <form
          v-if="view.editing?.id === task.id"
          class="rename"
          @submit.prevent="submit($event, task)"
        >
          <input
            v-focus
            name="title"
            aria-label="Edit task"
            :defaultValue="task.title"
            required
            :readonly="busy"
            @keydown.esc="cancel"
          />
          <button :disabled="blocked">Save</button>
          <button type="button" :disabled="busy" @click="cancel">Cancel</button>
        </form>
        <template v-else>
          <label>
            <input
              type="checkbox"
              :checked="!!task.done"
              :disabled="locked"
              @change="toggle($event, task)"
            />
            <span>{{ task.title }}</span>
          </label>
          <button
            class="edit"
            :disabled="locked"
            @click="Object.assign(view, { editing: task, message: '' })"
          >
            Edit
          </button>
          <button
            class="delete"
            :disabled="locked"
            @click="actions.remove([task])"
          >
            Delete
          </button>
        </template>
      </li>
    </ul>
    <p v-if="!visible.length && !blocked" class="empty">
      {{ rows.length ? "No tasks in this view." : "No tasks yet." }}
    </p>
    <footer>
      <button
        v-if="!view.batch"
        :disabled="locked"
        @click="Object.assign(view, { batch: true, message: '' })"
      >
        Batch add
      </button>
      <button
        v-if="remaining.row?.count"
        :disabled="locked"
        @click="actions.complete(matching(rows, 'Active'))"
      >
        Complete all
      </button>
      <button
        v-if="matching(rows, 'Completed').length"
        :disabled="locked"
        @click="actions.remove(matching(rows, 'Completed'))"
      >
        Clear completed
      </button>
    </footer>
    <div v-if="view.removed.length" class="undo" role="status">
      {{ view.removed.length }}
      {{ view.removed.length === 1 ? "task" : "tasks" }} deleted
      <button :disabled="locked" @click="actions.undo(view.removed)">
        Undo
      </button>
    </div>
  </main>
</template>
