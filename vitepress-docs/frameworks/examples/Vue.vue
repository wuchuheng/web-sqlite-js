<script setup lang="ts">
import { computed, ref } from "vue";
import {
  useDb,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/vue";
import { type Todo, all, newest, insert, titles, explain } from "./todos";

const db = useDb();
const list = useQuery<Todo>(all);
const latest = useFirst<Todo>(newest);
const add = useExec<string>(insert);
const batch = useTransaction();
const saving = ref(false);
const error = ref("");
const busy = computed(
  () => db.loading || list.loading || latest.loading || saving.value,
);
const readError = computed(() => db.error ?? list.error ?? latest.error);

async function run(event?: Event) {
  error.value = "";
  try {
    if (event) {
      const form = event.currentTarget as HTMLFormElement;
      const tasks = titles(form);
      saving.value = true;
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
    error.value = explain(reason);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main>
    <h1>Todo list</h1>
    <form @submit.prevent="run($event)">
      <input
        name="title"
        aria-label="Tasks"
        placeholder="Pack, Find map"
        required
        :disabled="busy"
      />
      <button :disabled="busy || !!readError">Add</button>
      <button type="button" :disabled="busy" @click="run()">Refresh</button>
    </form>
    <output>{{ busy ? "Loading…" : (readError?.message ?? error) }}</output>
    <p>Latest: {{ latest.row?.title ?? "—" }}</p>
    <ol>
      <li v-for="task in list.rows" :key="task.id">{{ task.title }}</li>
    </ol>
  </main>
</template>
