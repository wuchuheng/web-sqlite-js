<script setup lang="ts">
import { ref } from "vue";
import { notes } from "./store";

const rows = ref<string[]>([]);
const busy = ref(false);
const error = ref("");

async function run(event?: Event) {
  const entry = event
    ? new FormData(event.currentTarget as HTMLFormElement)
    : undefined;
  busy.value = true;
  error.value = "";
  try {
    rows.value = await notes(entry);
  } catch (reason) {
    error.value = String(reason);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main>
    <h1>Field notes</h1>
    <form @submit.prevent="run($event)">
      <input name="body" aria-label="Note" placeholder="Note" />
      <button :disabled="busy">Save</button>
      <button :disabled="busy" type="button" @click="run()">Read notes</button>
    </form>
    <output>{{ error }}</output>
    <ol>
      <li v-for="(text, i) in rows" :key="i">{{ text }}</li>
    </ol>
  </main>
</template>
