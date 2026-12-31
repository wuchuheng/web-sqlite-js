<script setup lang="ts">
import { computed, ref } from "vue";
import { useDb, useQuery, useTransaction } from "web-sqlite-js/vue";
import { select, insert, createBook } from "./store";

const db = useDb();
const list = useQuery<{ body: string }>(select);
const batch = useTransaction();
const pending = ref(false);
const busy = computed(
  () => db.loading || !!db.error || list.loading || pending.value,
);
const error = ref("");

async function run(event?: Event) {
  const entry = event
    ? new FormData(event.currentTarget as HTMLFormElement)
    : undefined;
  error.value = "";
  pending.value = true;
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
    error.value = String(reason);
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <main>
    <h1>Field notes</h1>
    <form @submit.prevent="run($event)">
      <input name="book" aria-label="Notebook" placeholder="Notebook" />
      <input name="body" aria-label="Note" placeholder="Note" />
      <button :disabled="busy || !!list.error">Save</button>
      <button :disabled="busy" type="button" @click="run()">Read notes</button>
    </form>
    <output>{{ db.error?.message ?? list.error?.message ?? error }}</output>
    <ol>
      <li v-for="(text, i) in list.rows" :key="i">{{ text.body }}</li>
    </ol>
  </main>
</template>
