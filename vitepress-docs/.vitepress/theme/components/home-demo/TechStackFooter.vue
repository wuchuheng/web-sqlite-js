<script setup>
import { ref } from "vue";
import FirstQuery from "./FirstQuery.md";

const videoDialog = ref(null);
const showVideo = ref(false);
const videoFailed = ref(false);

function watchVideo() {
  videoFailed.value = false;
  showVideo.value = true;
  videoDialog.value.showModal();
}

const features = [
  {
    icon: "database",
    title: "SQLite queries",
    href: "/essentials.html#execute",
    description: "Create a contact, look it up by name and update its email.",
  },
  {
    icon: "folder-open",
    title: "Local storage",
    href: "/storage.html",
    description:
      "Reopen your database after a reload. Clearing site data can remove it.",
  },
  {
    icon: "gears",
    title: "Web Workers",
    href: "/storage.html#web-worker",
    description:
      "Keep the interface responsive by running queries in a background thread.",
  },
  {
    icon: "rotate-left",
    title: "Transactions",
    href: "/transactions.html#rollback",
    description:
      "Save related changes together or roll them all back if a step fails.",
  },
  {
    icon: "code-branch",
    title: "Schema migrations",
    href: "/releases.html",
    description:
      "Apply versioned schema changes when someone opens your updated app.",
  },
  {
    icon: "magnifying-glass",
    title: "DevTools",
    href: "/devtools.html",
    description: "Explore saved rows and inspect SQL logs in Chrome DevTools.",
  },
];
</script>

<template>
  <div class="details">
    <section class="example">
      <div>
        <h2>Your first query</h2>
        <p>
          After installing the package,
          <a href="/getting-started.html#setup-http-headers"
            >set two HTTP headers</a
          >. Paste this into your app’s JavaScript module to create a table,
          save a user and read the row back.
        </p>
      </div>
      <div class="vp-doc"><FirstQuery /></div>
      <div>
        <ol class="steps">
          <li><code>openDB</code> opens a local database.</li>
          <li><code>exec</code> creates the table and saves Alice.</li>
          <li><code>query</code> reads the row with ID 1.</li>
          <li><code>close</code> releases the connection. The file stays.</li>
        </ol>
        <h3>Expected output</h3>
        <pre><code>[{
  id: 1,
  username: "Alice",
  email: "alice@example.com"
}]</code></pre>
        <a class="link" href="/essentials.html">Try the CRUD tutorial →</a>
      </div>
    </section>

    <section>
      <h2>How it works</h2>
      <p>
        SQLite runs as WebAssembly in a Web Worker, so your page stays
        responsive. The worker reads and writes a file in this site’s origin
        private file system (OPFS).
      </p>
      <div class="architecture">
        <ImagePreviewer mobile="/diagrams/architecture-mobile.svg"
          ><img
            src="/diagrams/architecture.svg"
            width="891"
            height="132"
            loading="lazy"
            alt="Your app sends SQL to SQLite in a worker and receives results. SQLite reads and writes a local file in OPFS."
        /></ImagePreviewer>
      </div>
      <ul class="features">
        <li v-for="feature in features" :key="feature.href">
          <a :href="feature.href">
            <i
              :class="['fa-solid', 'fa-' + feature.icon]"
              aria-hidden="true"
            ></i>
            <h3>{{ feature.title }} <span aria-hidden="true">→</span></h3>
            <p>{{ feature.description }}</p>
          </a>
        </li>
      </ul>
    </section>

    <section class="extension">
      <div>
        <h2>Inspect your database</h2>
        <p>
          Add the SQLite panel to Chrome DevTools. Browse tables, run queries
          and follow changes while your app is open.
        </p>
        <a
          class="link"
          href="https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh"
          target="_blank"
          rel="noopener noreferrer"
          >Install the extension
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M4 16 16 4M5 4h11v11" /></svg
        ></a>
      </div>
      <div class="preview">
        <ImagePreviewer>
          <img
            src="/web-sqlite-devtools.webp"
            width="1028"
            height="268"
            loading="lazy"
            alt="SQLite panel showing three rows in the users table"
          />
        </ImagePreviewer>
        <button type="button" @click="watchVideo">
          <i class="fa-solid fa-play" aria-hidden="true"></i> Watch video · 0:32
        </button>
      </div>
      <dialog
        ref="videoDialog"
        aria-label="Web SQLite DevTools demo"
        @click.self="videoDialog.close()"
        @close="showVideo = false"
      >
        <button
          type="button"
          aria-label="Close video"
          @click="videoDialog.close()"
        >
          ×
        </button>
        <p v-if="videoFailed" role="alert">
          This video couldn’t play.
          <a href="/web-sqlite-js-demo-v2.mp4" download>Download the MP4</a>
          or <a href="/devtools.html">read the DevTools guide</a>.
        </p>
        <video
          v-else-if="showVideo"
          src="/web-sqlite-js-demo-v2.mp4"
          poster="/web-sqlite-dev-tool-thubnail.png"
          controls
          autoplay
          @error="videoFailed = true"
        ></video>
      </dialog>
    </section>

    <a class="finish" href="/getting-started.html"
      >Start your first database →</a
    >
  </div>
</template>

<style scoped>
.details {
  width: min(100%, 1160px);
  color: var(--vp-c-text-1);
  font: 16px/1.65 var(--vp-font-family-base);
}

section {
  border-top: 1px dashed var(--vp-c-text-3);
  padding: clamp(32px, 4vw, 54px) 0;
}

h2 {
  font:
    700 clamp(30px, 3.2vw, 38px) / 1.2 Kalam,
    cursive;
}

h3 {
  font-size: 17px;
  font-weight: 600;
}

p {
  color: var(--vp-c-text-2);
  margin: 12px 0 20px;
  max-width: 74ch;
}

.link,
p a,
.finish {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

p a,
a:hover,
a:hover h3 {
  text-decoration: underline;
  text-underline-offset: 0.18em;
}

.example,
.extension {
  display: grid;
  grid-template-columns: 1fr 1.5fr;
  gap: clamp(24px, 4vw, 56px);
  align-items: center;
}

.example > div,
.preview {
  min-width: 0;
}

@media (min-width: 861px) {
  .example {
    grid-template-columns: 1.45fr 1fr;
    row-gap: 0;
  }

  .example > :first-child {
    align-self: end;
  }

  .example > :last-child {
    align-self: start;
  }

  .example .vp-doc {
    grid-column: 1;
    grid-row: 1 / span 2;
  }
}

.example pre {
  margin: 8px 0 18px;
  border-left: 3px solid #70b393;
  padding-left: 14px;
  font: 14px/1.55 var(--vp-font-family-mono);
  overflow-x: auto;
}

.vp-doc :deep(.language-js) {
  margin: 0;
  border: 1px solid var(--vp-c-default-1);
  border-radius: 10px;
  box-shadow: 3px 4px var(--vp-c-divider);
  --vp-code-font-size: 14px;
  --vp-code-line-height: 1.55;
}

.vp-doc :deep(.language-js > button.copy) {
  opacity: 1;
  top: 6px;
  right: 6px;
}

.vp-doc :deep(.lang) {
  display: none;
}

.vp-doc :deep(.language-js code) {
  width: 100%;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  padding: 0 16px;
}

.steps {
  margin: 0 0 20px;
  padding-left: 1.25em;
  list-style: decimal;
  font-size: 15px;
}
.steps code {
  font-weight: 600;
  color: var(--vp-c-brand-1);
}
.link svg {
  display: inline;
  vertical-align: middle;
}
.architecture {
  max-width: 900px;
  margin: 22px auto;
}
.features {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 26px;
  margin-top: 32px;
}

.features a {
  position: relative;
  display: block;
  padding: 10px 8px 10px 42px;
  border-radius: 10px;
  height: 100%;
  text-decoration: none;
}

.features i {
  position: absolute;
  left: 10px;
  top: 15px;
  color: var(--vp-c-brand-1);
  font-size: 19px;
}

.features p {
  margin: 4px 0 0;
  font-size: 15px;
}

.features a:is(:hover, :focus-visible) {
  background: var(--vp-c-brand-soft);
}
.preview {
  display: grid;
  position: relative;
  border: 2px solid;
  border-radius: 12px 6px 8px 6px;
  box-shadow: 3px 4px var(--vp-c-divider);
  overflow: hidden;
}

.preview > button {
  display: block;
  width: 100%;
  font: 600 16px/1.5 var(--vp-font-family-base);
  background: #ace2c7;
  color: #222b29;
  padding: 8px;
}

.preview i {
  margin-right: 6px;
  font-size: 14px;
}

.preview > button:hover {
  background: #92d6b6;
}

dialog {
  margin: auto;
  padding: 0;
  width: min(92vw, 960px);
  background: #121416;
  color: white;
  border: 0;
  border-radius: 12px;
}

dialog::backdrop {
  background: rgb(0 0 0 / 75%);
}

dialog p {
  margin: 0 auto 46px;
  text-align: center;
  color: white;
}

dialog a {
  color: #ace2c7;
}

dialog button {
  display: block;
  margin-left: auto;
  width: 46px;
  height: 46px;
  font-size: 28px;
}

video {
  width: 100%;
  max-height: calc(90dvh - 46px);
}

.finish {
  display: block;
  text-align: center;
  width: fit-content;
  margin: auto;
  padding: 10px 20px;
  font-size: 16px;
  border: 2px solid #282a2e;
  background: #ace2c7;
  color: #222b29;
  border-radius: 9px 6px 8px 10px;
  box-shadow: 2px 2px #282a2e;
}

@media (max-width: 860px) {
  .features {
    grid-template-columns: repeat(2, 1fr);
  }
  .example,
  .extension {
    grid-template-columns: 1fr;
  }

  .example > div:first-child p {
    margin-bottom: 0;
  }
}

@media (max-width: 560px) {
  .features {
    grid-template-columns: 1fr;
    gap: 18px;
  }

  .vp-doc :deep(.language-js pre) {
    padding-top: 48px;
  }

  .vp-doc :deep(.lang) {
    display: block;
    inset: 12px auto auto 16px;
    opacity: 1;
  }
}
</style>
