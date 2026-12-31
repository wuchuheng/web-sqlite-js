<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";

const props = defineProps<{
  name: string;
  src?: string;
  sourceFiles?: [string, string];
  steps: { name: string; text: string }[];
}>();
const step = ref(1);
const ready = ref(false);
const files = [
  "This step",
  ...(props.sourceFiles ?? ["index.html", "field.css"]),
];
const file = ref(0);
// Keep the completed app mounted so changing a hint preserves snapshot links.
const src = computed(() => props.src ?? `/steps/${step.value}.html`);

function readStep() {
  const index = props.steps.findIndex(
    (_, i) => location.hash === "#step-" + (i + 1),
  );
  if (index < 0 && location.hash) return;
  step.value = index < 0 ? 1 : index + 1;
  file.value = 0;
}

function choose(n: number) {
  location.hash = "step-" + n;
}

onMounted(() => {
  readStep();
  ready.value = true;
  window.addEventListener("hashchange", readStep);
});
onUnmounted(() => window.removeEventListener("hashchange", readStep));
</script>

<template>
  <section class="lesson" :aria-label="name">
    <nav aria-label="Tutorial steps" class="choices">
      <button
        v-for="(item, i) in steps"
        :key="item.name"
        :id="'step-' + (i + 1)"
        type="button"
        :aria-current="step === i + 1 ? 'step' : undefined"
        @click="choose(i + 1)"
      >
        <span>{{ i + 1 }}</span
        >{{ item.name }}
      </button>
    </nav>
    <p aria-live="polite">{{ steps[step - 1].text }}</p>
    <LiveExample
      v-if="ready"
      :key="src"
      :src="src"
      :name="name"
      :show-full-step="file === 0"
    >
      <div class="lesson-code">
        <div class="tabs" role="group" aria-label="Source files">
          <button
            v-for="(label, i) in files"
            :key="label"
            type="button"
            :aria-pressed="file === i"
            @click="file = i"
          >
            {{ label }}
          </button>
        </div>
        <div class="blocks">
          <div v-show="file === 0"><slot name="excerpt" :step="step" /></div>
          <div v-show="file === 1"><slot name="html" :step="step" /></div>
          <div v-show="file === 2"><slot name="css" /></div>
        </div>
      </div>
    </LiveExample>
    <div class="explanation">
      <slot name="explanation" :step="step" />
    </div>
    <button
      v-if="step < steps.length"
      type="button"
      class="next-step"
      @click="choose(step + 1)"
    >
      Next · {{ steps[step].name }} →
    </button>
  </section>
</template>

<style scoped>
.choices,
.tabs {
  display: flex;
  border-bottom: 1px solid var(--vp-c-divider);
}
button {
  min-height: 44px;
  border-bottom: 2px solid transparent;
  color: var(--vp-c-text-2);
  font-weight: 600;
  font-size: 14px;
  padding: 0.45rem;
  scroll-margin-top: calc(var(--vp-nav-height) + 60px);
}
.choices button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 1;
}
.choices span {
  border-radius: 50%;
  width: 1.6rem;
  line-height: 1.6rem;
  background: var(--vp-c-bg-soft);
  flex: none;
}
.next-step {
  display: block;
  margin-left: auto;
  color: var(--vp-c-brand-1);
}
.choices button[aria-current] span {
  background: var(--vp-c-brand-1);
  color: var(--vp-c-bg-elv);
}
.tabs {
  gap: 6px;
  padding-inline: 10px;
}
button[aria-current],
button[aria-pressed="true"],
button:hover {
  color: var(--vp-c-brand-1);
  border-color: currentColor;
}
.lesson-code :deep(pre code) {
  font-size: 13px;
}
@media (max-width: 680px) {
  .choices button {
    flex-direction: column;
    line-height: 1.4;
  }
  button {
    font-size: 13px;
    padding: 6px 4px;
  }
  .lesson-code :deep(pre code) {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    width: 100%;
    padding-inline: 15px;
  }
}
</style>
