<script setup>
import { computed } from "vue";

const props = defineProps({
  data: Array,
  status: String,
  error: Boolean,
  demo: Boolean,
  operation: String,
});
const columns = computed(() => Object.keys(props.data[0] ?? {}));
const message = computed(() => {
  if (props.status === "opening") return "Opening database…";
  if (props.status === "failed") return "Database unavailable";
  if (props.error) return "SQL could not run. Check the editor.";
  if (!props.data.length) return "No results";
  return "";
});
</script>

<template>
  <section class="table-container" aria-label="Live Data View">
    <div class="table-scroll" :class="{ demo }">
      <p v-if="message" class="message">{{ message }}</p>
      <table v-else :class="demo && operation">
        <thead>
          <tr>
            <th v-for="key in columns" :key="key" scope="col">{{ key }}</th>
          </tr>
        </thead>
        <!-- Only the demo has a known schema and stable, unique row IDs. -->
        <TransitionGroup v-if="demo" tag="tbody" name="row">
          <tr v-for="row in data" :key="row.id">
            <td v-for="key in columns" :key="key">
              <Transition name="cell"
                ><span :key="row[key]">{{ row[key] }}</span></Transition
              >
            </td>
          </tr>
        </TransitionGroup>
        <tbody v-else>
          <tr v-for="(row, index) in data" :key="index">
            <td v-for="key in columns" :key="key">{{ row[key] ?? "NULL" }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.table-container {
  width: 100%;
  padding: 0;
  min-width: 0;
}
.table-scroll {
  background: #fdfbf6;
  color: #242b27;
  border: 1px solid #bdbbb0;
  overflow: auto;
  max-height: 300px;
  min-height: 166px;
  font: 14px/1.45 var(--vp-font-family-base);
  scrollbar-width: thin;
  scrollbar-color: #a8b1aa transparent;
}
.table-scroll::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
.table-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.table-scroll::-webkit-scrollbar-thumb {
  background: #a8b1aa;
  border: 2px solid transparent;
  border-radius: 9999px;
  background-clip: padding-box;
}
.table-scroll:hover {
  scrollbar-color: #68756b transparent;
}
.table-scroll:hover::-webkit-scrollbar-thumb {
  background: #68756b;
  background-clip: padding-box;
}
.message {
  padding: 18px 12px;
  text-align: center;
}
table {
  width: 100%;
  border-spacing: 0;
  border-collapse: separate;
}
th,
td {
  padding: 8px;
  text-align: left;
  overflow-wrap: anywhere;
  min-width: 6em;
  border-right: 1px solid #cdcac0;
}
th:last-child,
td:last-child {
  border-right: 0;
}
th {
  background: #efede4;
  font-weight: 600;
  position: sticky;
  top: 0;
  z-index: 1;
}
td {
  border-top: 1px solid #cdcac0;
}
/* Reserve the header and three rows, even when the third row is absent. */
.demo {
  --row-height: 41px;
  min-height: calc(4 * var(--row-height) + 2px);
}
.demo table {
  table-layout: fixed;
}
.demo tr {
  height: var(--row-height);
}
.demo :is(td, th) {
  min-width: 0;
  padding: 4px 8px;
}
.demo :is(td, th):first-child {
  width: 12%;
  text-align: center;
}
.demo th:nth-child(2) {
  width: 33%;
}
td span {
  display: block;
}
/* Vue keeps the outgoing value mounted for one frame. Don't stack it above the new one. */
.cell-leave-active {
  display: none;
}
.demo tbody tr:nth-child(2):last-child td {
  box-shadow: 0 1px #cdcac0;
}
@media (max-width: 420px) {
  .table-scroll {
    font-size: 13px;
  }
  .demo :is(td, th) {
    padding-inline: 4px;
  }
  .demo th:nth-child(2) {
    width: 31%;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .select tbody tr {
    animation: read 700ms ease-out both;
  }
  .select tbody tr:nth-child(2) {
    animation-delay: 120ms;
  }
  .insert .row-enter-active {
    animation: add 1750ms ease-out;
  }
  .update .cell-enter-active {
    animation: change 950ms ease-out;
  }
  .delete .row-leave-active {
    animation: remove 550ms ease-in forwards;
  }
}
@keyframes read {
  from {
    background: #caf1df;
  }
}
@keyframes add {
  0% {
    opacity: 0;
  }
  15%,
  55% {
    opacity: 1;
    background: #c9f1df;
  }
}
@keyframes change {
  0%,
  35% {
    background: #ffe195;
    box-shadow: 0 0 0 3px #ffe195;
    border-radius: 2px;
  }
}
@keyframes remove {
  45% {
    background: #ffcfc5;
  }
  to {
    opacity: 0;
    background: #ffcfc5;
  }
}
@media (max-width: 530px) {
  .demo {
    --row-height: 34px;
    min-height: 138px;
  }
}
@media (max-width: 360px) {
  .table-scroll {
    font-size: 11px;
  }
}
</style>
