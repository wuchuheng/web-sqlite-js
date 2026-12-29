<script setup>
import { chromeStore } from "../../../navigation";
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
      <image
        href="/logo.svg"
        x="15"
        y="23"
        width="176"
        height="176"
        transform="translate(20 21) scale(.8)"
      />
      <g transform="translate(941 64) scale(.8) rotate(8 85 70)">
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
      web-sqlite-js is a JavaScript and TypeScript library. Save a row locally,
      reload the page and read it back.
    </p>

    <div class="actions">
      <a class="start" href="/getting-started.html">
        Get Started <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
      </a>
      <a
        class="extension"
        :href="chromeStore"
        target="_blank"
        rel="noopener noreferrer"
        title="Open Web SQLite DevTools in the Chrome Web Store (new tab)"
      >
        <i class="fa-brands fa-chrome" aria-hidden="true"></i>
        Install DevTools
      </a>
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
  padding: clamp(18px, 4.1vw, 59px) 0 20px;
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
  max-width: 60ch;
  text-wrap: balance;
  margin: 10px auto 24px;
  line-height: 1.55;
}

.actions,
.actions > a {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}

.actions > a {
  gap: 10px;
  min-height: 46px;
  padding: 4px 19px;
  font: 650 16px/1.4 var(--vp-font-family-base);
  color: #222b29;
  border: 2px solid #282a2e;
  box-shadow: 2px 2px #282a2e;
  border-radius: 10% 5% 8% 6% / 20% 16% 13% 25%;
}

.start {
  background: #ace2c7;
}

.extension {
  background: #f8f6ee;
}

.dark .extension {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  border-color: var(--vp-c-text-2);
}

i {
  font-size: 0.76em;
}

.actions > a:is(:hover, :focus-visible) {
  box-shadow: 3px 3px #282a2e;
  transform: translate(-1px, -1px);
}

.actions .vp-doc {
  min-width: 0;
  max-width: 100%;
}

.vp-doc .install {
  margin: 0;
  background: var(--vp-c-bg-alt);
  min-height: 46px;
  display: flex;
  align-items: center;
  overflow: visible;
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
  min-width: 0;
  padding: 0;
  overflow: visible;
}

.vp-doc .install code {
  width: auto;
  padding: 0 6px 0 8px;
  font-size: inherit;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.vp-doc .install button.copy {
  position: relative;
  inset: auto;
  flex: none;
  order: 1;
  opacity: 1;
  border: none;
  background-color: transparent;
}

@media (max-width: 1100px) {
  .sketch {
    bottom: auto;
  }
}

@media (max-width: 735px) {
  .sketch {
    display: none;
  }
}

@media (max-width: 760px) {
  .actions {
    max-width: 350px;
    margin: 0 auto;
    gap: 12px 8px;
  }

  .actions > a {
    padding: 4px 9px;
    font-size: 15px;
  }

  .vp-doc .install {
    font-size: 13px;
  }
}

@media (max-width: 540px) {
  h1 {
    font-size: clamp(38px, 11vw, 46px);
  }
  .hero {
    padding: 15px 0 0;
  }
  p {
    font-size: clamp(14px, 3.8vw, 16px);
    margin: 8px auto 18px;
  }
  .actions {
    gap: 10px;
  }
  .actions > a {
    gap: 7px;
    font-size: 14px;
  }
  .vp-doc .install {
    min-height: 40px;
    background: none;
    border: 0;
  }
  .vp-doc .install code {
    padding: 0;
  }
  .install span {
    display: none;
  }
}
</style>
