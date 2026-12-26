<script setup>
import { onMounted, onUnmounted, ref, watch } from "vue";

const props = defineProps({ animate: Boolean });
const emit = defineEmits(["arrived"]);
const compact = ref(false);
const progress = ref(props.animate ? 0 : 1);
let layout;
const resize = () => (compact.value = layout.matches);

// Trim the curve itself so the SVG marker stays at the moving tip.
const curve = (t, width, bend) =>
  `M4 18 Q${4 + (width / 2 - 4) * t} ${18 - bend * t} ${4 + (width - 8) * t} ${18 - 2 * bend * t * (1 - t)}`;

onMounted(() => {
  layout = window.matchMedia("(max-width: 990px)");
  resize();
  layout.addEventListener("change", resize);
  watch(
    () => props.animate,
    (running, _, onCleanup) => {
      if (
        !running ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        progress.value = 1;
        if (running) emit("arrived");
        return;
      }
      progress.value = 0;
      const start = performance.now();
      const draw = (now) => {
        progress.value = Math.min(1, Math.max(0, (now - start) / 800));
        if (progress.value < 1) frame = requestAnimationFrame(draw);
        else emit("arrived");
      };
      let frame = requestAnimationFrame(draw);
      onCleanup(() => cancelAnimationFrame(frame));
    },
    { immediate: true },
  );
});
onUnmounted(() => layout.removeEventListener("change", resize));
</script>

<template>
  <div class="worker" :class="{ animate }">
    <svg
      class="route"
      :viewBox="compact ? '0 0 60 32' : '0 0 178 32'"
      aria-hidden="true"
    >
      <defs>
        <marker
          id="worker-tip"
          refX="12"
          refY="8"
          markerWidth="16"
          markerHeight="16"
          markerUnits="userSpaceOnUse"
          orient="auto"
        >
          <path d="M2 2 Q7 5 12 8 Q6 11 2 14" />
        </marker>
      </defs>
      <path
        v-if="progress > 0"
        :d="compact ? curve(progress, 60, 4) : curve(progress, 178, 15)"
        stroke-dasharray="5 6"
        marker-end="url(#worker-tip)"
      />
    </svg>
    <span>
      <svg width="18" height="23" viewBox="0 0 18 23" aria-hidden="true">
        <path
          d="M11 1 2 13 8 12 6 22 16 9 10 10Z"
          fill="#ffda74"
          stroke="#292c28"
          stroke-width="1.7"
        />
      </svg>
      Web Worker
    </span>
  </div>
</template>

<style scoped>
.worker {
  position: relative;
  width: 178px;
  justify-self: center;
  align-self: stretch;
  display: grid;
  place-items: center;
}
.route {
  width: 178px;
  height: 32px;
  color: var(--vp-c-text-2);
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}
.animate .route {
  color: var(--vp-c-brand-1);
  stroke-width: 2.5;
}
svg {
  stroke-linecap: round;
  stroke-linejoin: round;
}
span {
  position: absolute;
  bottom: calc(50% + 12px);
  display: flex;
  align-items: center;
  gap: 5px;
  font:
    700 17px/1.3 Kalam,
    cursive;
  white-space: nowrap;
}
@media (max-width: 990px) {
  .worker {
    width: 100%;
    height: 60px;
  }
  .route {
    width: 60px;
    transform: rotate(90deg);
  }
  span {
    bottom: auto;
    left: calc(50% + 13px);
  }
}
</style>
