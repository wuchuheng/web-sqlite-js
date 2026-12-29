<script setup>
import { ref } from "vue";
import { chromeStore } from "../../../navigation";
import ExpectedOutput from "./ExpectedOutput.md";
import FirstQuery from "./FirstQuery.md";

const videoDialog = ref(null);
const showVideo = ref(false);
const videoFailed = ref(false);

function watchVideo() {
  videoFailed.value = false;
  showVideo.value = true;
  videoDialog.value.showModal();
}
</script>

<template>
  <div class="details">
    <section class="example">
      <div>
        <h2>Save a contact in your app</h2>
        <p>
          Start with an address book and one contact, Alice.
          <a href="/getting-started.html#quick-start">Install the library</a>
          and
          <a href="/getting-started.html#setup-http-headers"
            >set two HTTP headers</a
          >. Put this code in your app’s entry module and open the browser
          console.
        </p>
      </div>
      <div class="vp-doc"><FirstQuery /></div>
      <div>
        <h3>What the query returns</h3>
        <div class="output"><ExpectedOutput /></div>
        <p>
          Now remove both <code>db.exec</code> calls and reload the page. You’ll
          see Alice again. This time the app only reads the saved row.
        </p>
        <a class="link" href="/essentials.html">Change Alice’s email →</a>
        <p><a href="/tutorials/notes.html">Build a notes app →</a></p>
      </div>
    </section>

    <section class="extension">
      <div>
        <h2>Inspect your database</h2>
        <p>
          Try it with the row you saved in the playground. Open the SQLite panel
          in Chrome DevTools,
          <a href="/devtools.html">select the practice database</a> and look in
          the <code>users</code> table.
        </p>
        <a
          class="link"
          :href="chromeStore"
          target="_blank"
          rel="noopener noreferrer"
          >Install from Chrome Web Store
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
            src="/web-sqlite-devtools.png"
            width="1320"
            height="590"
            loading="lazy"
            alt="SQLite panel showing three rows in the users table"
          />
        </ImagePreviewer>
        <button type="button" @click="watchVideo">
          <i class="fa-solid fa-play" aria-hidden="true"></i> Watch earlier demo
          · 0:32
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

    <section>
      <h2>Where does the data go?</h2>
      <p>
        Web SQLite runs SQL in a Web Worker. The worker and SQLite WebAssembly
        ship in <a href="/examples/cdn.html">one JavaScript file</a>, so your
        app can run queries without a database server.
      </p>
      <p>
        The database lives in the browser’s
        <a href="/storage.html">Origin Private File System (OPFS)</a>. Return to
        the same site in the same browser profile to reopen it. Rows don’t sync
        across devices, and clearing site data can erase them.
      </p>
      <div class="architecture">
        <ImagePreviewer mobile="/diagrams/architecture-mobile.svg"
          ><img
            src="/diagrams/architecture.svg"
            width="986"
            height="185"
            loading="lazy"
            alt="Your app sends SQL to a Web Worker and receives results. SQLite runs in the worker and reads and writes a local database file in OPFS."
        /></ImagePreviewer>
      </div>
      <nav class="guides" aria-label="Advanced guides">
        <a class="link" href="/why.html">Why Web SQLite? →</a>
        <a class="link" href="/transactions.html">Transactions →</a>
        <a class="link" href="/releases.html">Schema migrations →</a>
      </nav>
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
a:hover {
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
  .details {
    margin-top: clamp(24px, 5vw, 68px);
  }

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

.output :deep(.copy),
.output :deep(.lang) {
  display: none;
}
.output :deep(pre) {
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

.link svg {
  display: inline;
  vertical-align: middle;
}
.architecture {
  max-width: 900px;
  margin: 22px auto;
}
.guides {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 24px;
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
  .example,
  .extension {
    grid-template-columns: 1fr;
  }

  .example > div:first-child p {
    margin-bottom: 0;
  }
}

@media (max-width: 560px) {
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
