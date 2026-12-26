<script setup>
defineProps({ animate: Boolean });
</script>

<template>
  <div
    class="worker"
    :class="{ animate }"
    aria-label="SQLite runs in a Web Worker. It reads and writes local files and returns results to the page."
  >
    <svg viewBox="0 0 184 360" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <marker
          id="arrow"
          viewBox="0 0 12 12"
          refX="10"
          refY="6"
          markerUnits="userSpaceOnUse"
          markerWidth="12"
          markerHeight="12"
          orient="auto-start-reverse"
        >
          <path d="m2 1 8 5-8 5" />
        </marker>
      </defs>
      <path class="link" d="M0 180H32" />
      <path
        class="link file"
        d="M92 209 Q98 288 176 282"
        marker-start="url(#arrow)"
      />
      <path class="link result" d="M92 152 Q98 101 176 108" />
    </svg>
    <span><i class="fa-solid fa-bolt" aria-hidden="true"></i> Web Worker</span>
  </div>
</template>

<style scoped>
.worker {
  position: relative;
  align-self: stretch;
  display: grid;
  place-items: center;
}
svg {
  position: absolute;
  width: 100%;
  height: 100%;
}
path {
  stroke: var(--vp-c-text-2);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
  vector-effect: non-scaling-stroke;
}
.link {
  stroke-dasharray: 4 6;
  marker-end: url(#arrow);
}
span {
  font:
    700 16px Kalam,
    cursive;
}
i {
  color: var(--vp-c-brand-1);
  font-size: 14px;
}
@media (prefers-reduced-motion: no-preference) {
  .animate .link {
    animation: send 450ms ease-out;
  }
  .animate .file {
    animation-delay: 120ms;
  }
  .animate .result {
    animation-delay: 250ms;
  }
}
@keyframes send {
  from {
    stroke-dashoffset: 32;
    stroke: var(--vp-c-brand-1);
    stroke-width: 3;
  }
}
@media (max-width: 990px) {
  .worker {
    display: none;
  }
}
</style>
