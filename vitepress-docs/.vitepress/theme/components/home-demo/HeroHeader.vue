<script setup>
defineEmits(["try-live"]);
</script>

<template>
  <header class="hero">
    <svg
      class="sketch"
      viewBox="0 0 1120 210"
      fill="none"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <g transform="translate(34 26) rotate(-9 65 84)">
        <image href="/logo.svg" x="28" width="82" height="82" />
        <path d="M10 72q-1 38 1 74c4 24 115 23 116 0l1-74" fill="#a9decb" />
        <path d="M11 122c4 23 111 23 116-1M10 97c4 23 114 22 118 0" />
        <path d="M10 72c-1-24 114-24 118 0 2 23-114 23-118 0Z" fill="#dcf6ea" />
        <path
          d="M29 94v4m0 20v5m0 20v4"
          stroke="currentColor"
          stroke-width="5"
        />
        <path class="rays" d="m6 39-13-7m25-6L12 12m98 19 9-13m-1 23 13-4" />
      </g>
      <g transform="translate(926 54) rotate(8 85 70)">
        <path
          d="M11 123 5 27Q4 21 10 21l46-1 12 12 79-2q5 0 5 5l2 88Z"
          fill="#ecb16f"
        />
        <g transform="rotate(-13 88 64)">
          <path d="M38 103q1-53-1-105l102 2-1 101Z" fill="#fffdf8" />
          <path d="M54 13h34m9 0h24M54 26l62 1" />
        </g>
        <path
          d="m11 123 11-70q1-5 6-5l138-1-12 76q-68 2-143 0Z"
          fill="#ffd993"
        />
        <path d="m77 74-13 11 11 9m23-20 12 10-13 10m-5-25L81 99" />
        <path class="rays" d="m157-8 4-17m7 25 14-11m-7 23 11-1" />
      </g>
    </svg>

    <h1>SQLite in your <span>browser.</span></h1>
    <p>
      Run SQL without a database server. Your data stays in this browser across
      page reloads.
    </p>

    <div class="actions">
      <a class="start" href="/getting-started.html">
        Get Started <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
      </a>
      <button class="try" type="button" @click="$emit('try-live')">
        <i class="fa-solid fa-play" aria-hidden="true"></i> Try it live
      </button>
      <div class="vp-doc">
        <div class="language-bash install">
          <button
            type="button"
            class="copy"
            aria-label="Copy install command"
            title="Copy install command"
          ></button>
          <span aria-hidden="true">$</span>
          <pre><code>npm install web-sqlite-js</code></pre>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.hero {
  width: min(100%, 1120px);
  position: relative;
  text-align: center;
  padding: clamp(18px, 3vw, 42px) 0 10px;
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-base);
}

.sketch {
  color: #282a2e;
  position: absolute;
  inset: 0;
  margin: auto;
  width: 100%;
  pointer-events: none;
}

.rays {
  stroke: var(--vp-c-text-1);
}

h1 {
  position: relative;
  font:
    700 clamp(44px, 5.5vw, 64px) / 1.1 Kalam,
    cursive;
  text-wrap: balance;
  letter-spacing: -0.03em;
}

h1 span {
  position: relative;
  isolation: isolate;
  white-space: nowrap;
}

h1 span::before {
  content: "";
  position: absolute;
  inset: 48% -3% 25%;
  z-index: -1;
  background: #ffdf87;
  border-radius: 8% 35% 14% 28%;
  transform: rotate(-3deg);
}

.dark h1 span::before {
  background: #785e28;
}

p {
  font-size: clamp(16px, 1.7vw, 19px);
  color: var(--vp-c-text-2);
  max-width: 48ch;
  text-wrap: balance;
  margin: 10px auto 24px;
  line-height: 1.55;
}

.actions,
.start,
.try {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}

.start,
.try {
  gap: 10px;
  min-height: 46px;
  padding: 4px 19px;
  font: 650 16px/1.4 var(--vp-font-family-base);
  color: #222b29;
  border: 2px solid #282a2e;
  box-shadow: 2px 2px #282a2e;
}

.start {
  background: #ace2c7;
  border-radius: 10% 5% 8% 6% / 20% 16% 13% 25%;
}

.try {
  background: #ffe3df;
  border-radius: 6% 8% 5% 8% / 18% 26% 16% 22%;
}

i {
  font-size: 0.76em;
}

.start:is(:hover, :focus-visible),
.try:is(:hover, :focus-visible) {
  box-shadow: 3px 3px #282a2e;
  transform: translate(-1px, -1px);
}

.vp-doc .install {
  margin: 0;
  background: var(--vp-c-bg-alt);
  height: 46px;
  display: flex;
  align-items: center;
  border-radius: 8px;
  border: 1px solid var(--vp-c-default-1);
  font: 14px var(--vp-font-family-mono);
}

.install span {
  color: var(--vp-c-text-2);
  padding-left: 12px;
  user-select: none;
}

.vp-doc .install pre {
  padding: 0;
}

.vp-doc .install code {
  padding: 0 48px 0 8px;
  font-size: inherit;
}

.vp-doc .install button.copy {
  opacity: 1;
  top: 2px;
  right: 2px;
  border: none;
  background-color: transparent;
}

@media (max-width: 1000px) {
  .sketch {
    bottom: auto;
  }
}

@media (min-width: 456px) and (max-width: 735px) {
  .sketch {
    display: none;
  }
}

@media (max-width: 680px) {
  .actions {
    max-width: 350px;
    margin: 0 auto;
    gap: 12px 8px;
  }

  .start,
  .try {
    padding: 4px 9px;
    font-size: 15px;
  }

  .vp-doc .install {
    font-size: 13px;
  }
}
</style>
