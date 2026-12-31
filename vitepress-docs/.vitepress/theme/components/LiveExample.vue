<script setup lang="ts">
import { useData } from "vitepress";
import { ref, onBeforeUnmount, onMounted, nextTick, watch } from "vue";
defineProps<{ src: string; name: string; showFullStep?: boolean }>();
const frame = ref<HTMLIFrameElement>();
const height = ref(200);
const expanded = ref(false);
const source = ref<HTMLElement>();
async function toggle() {
  expanded.value = !expanded.value;
  await nextTick();
  if (!expanded.value) source.value?.scrollIntoView({ block: "nearest" });
}
const { isDark } = useData();
function theme() {
  const root = frame.value?.contentDocument?.documentElement;
  if (root) root.dataset.theme = isDark.value ? "dark" : "light";
}
watch(isDark, theme);
let observer: ResizeObserver | undefined;
function resize() {
  theme();
  observer?.disconnect();
  const body = frame.value?.contentDocument?.body;
  // The lazy iframe's initial about:blank body grows with its own viewport.
  if (!body || body.ownerDocument.URL === "about:blank") return;
  observer = new ResizeObserver(() => {
    height.value = Math.max(
      154,
      Math.ceil(body.getBoundingClientRect().bottom + 24),
    );
  });
  observer.observe(body);
}
const clipped = ref(false);
let sourceObserver: ResizeObserver | undefined;
onMounted(() => {
  resize();
  const blocks = source.value?.querySelector(".blocks");
  if (!blocks) return;
  sourceObserver = new ResizeObserver(() => {
    clipped.value = blocks.scrollHeight > blocks.clientHeight;
  });
  sourceObserver.observe(blocks);
  blocks.querySelectorAll("pre").forEach((pre) => sourceObserver!.observe(pre));
});
onBeforeUnmount(() => {
  observer?.disconnect();
  sourceObserver?.disconnect();
});
</script>

<template>
  <section class="live-example" :aria-label="name">
    <header>
      <strong><i></i>Live example</strong>
      <button
        type="button"
        @click="frame?.contentWindow?.location.reload()"
        aria-label="Reload example"
        title="Reload the example without clearing its database"
      >
        <span aria-hidden="true">↻</span> Reload
      </button>
      <a
        :href="src"
        target="_blank"
        rel="noopener"
        aria-label="Open example in new tab"
        title="Open in a new tab"
        >↗</a
      >
    </header>
    <iframe
      :key="src"
      ref="frame"
      :title="name"
      :src="src"
      :style="{ height: height + 'px' }"
      @load="resize"
    ></iframe>
    <div
      v-if="$slots.default"
      class="source"
      ref="source"
      :class="{ excerpt: !showFullStep && !expanded, clipped }"
    >
      <slot />
    </div>
    <button
      v-if="!showFullStep && (expanded || clipped)"
      class="expand"
      type="button"
      :aria-expanded="expanded"
      @click="toggle"
    >
      {{ expanded ? "Collapse source" : "Show full source" }}
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M3 6l5 5 5-5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
        />
      </svg>
    </button>
  </section>
</template>

<style scoped>
.live-example {
  overflow: hidden;
  margin: 20px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 13px;
  background: var(--vp-c-bg-elv);
  box-shadow: 0 3px 10px #1c322008;
}
header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px 7px 18px;
  font-size: 13px;
  border-bottom: 1px solid var(--vp-c-divider);
}
strong {
  color: var(--vp-c-brand-1);
  margin-right: auto;
  display: flex;
  align-items: center;
  gap: 9px;
}
i {
  border-radius: 50%;
  height: 7px;
  width: 7px;
  background: #2b9560;
  box-shadow: 0 0 0 4px var(--vp-c-brand-soft);
}
header a,
header button {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  border-radius: 7px;
  padding: 2px 8px;
  color: var(--vp-c-text-2);
  text-decoration: none;
  font-weight: 500;
}
header a,
header span {
  font: 19px/1 system-ui;
}
header a:hover,
header button:hover {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-brand-1);
}
iframe {
  display: block;
  width: 100%;
  border: 0;
}
.source {
  border-top: 1px solid var(--vp-c-divider);
}
.source :deep(.vp-code-group),
.source :deep(div[class*="language-"]) {
  box-shadow: none !important;
  border-radius: 0 !important;
  margin: 0 !important;
}
.source :deep(.vp-code-group .tabs) {
  margin: 0;
  border-radius: 0;
  padding: 0 10px;
}
.source.excerpt :deep(.blocks) {
  max-height: 15rem;
  overflow: clip;
}
.source.excerpt.clipped :deep(.blocks) {
  mask-image: linear-gradient(black 79%, transparent);
}
.source {
  scroll-margin-block-start: 100px;
}
.expand {
  display: flex;
  gap: 6px;
  width: 100%;
  justify-content: center;
  align-items: center;
  color: var(--vp-c-brand-1);
  font-size: 13px;
  font-weight: 600;
  padding: 10px;
  border-top: 1px solid var(--vp-c-divider);
}
.expand:hover {
  background: var(--vp-c-brand-soft);
}
.expand[aria-expanded="true"] svg {
  transform: rotate(180deg);
}
@media (max-width: 480px) {
  .source.excerpt :deep(.blocks) {
    max-height: 12rem;
  }
}
.source :deep(.vp-code-group pre code) {
  font-size: 13px;
}
@media (max-width: 480px) {
  .live-example {
    margin-inline: -9px;
  }
  header a,
  header button {
    min-height: 40px;
  }
  .source :deep(.vp-code-group pre code) {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    width: 100%;
    padding-inline: 15px;
  }
}
</style>
