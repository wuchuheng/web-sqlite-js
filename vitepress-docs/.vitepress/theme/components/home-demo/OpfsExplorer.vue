<script setup>
import { computed, ref } from "vue";
import { activeFile } from "./database-work";

const props = defineProps({
  status: String,
  stage: String,
  busy: Boolean,
  dbName: { type: String, default: "local-demo" },
});

defineEmits(["reset"]);
const icon = ref(null);
const isDownloading = ref(false);
const fileMeta = ref(null);
const statusText = ref("");

const formatBytes = (bytes) => {
  if (typeof bytes !== "number" || Number.isNaN(bytes)) return "n/a";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  const exponent = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)) - 1,
  );
  const value = bytes / 1024 ** (exponent + 1);
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[exponent]}`;
};

const displayFilename = computed(() => {
  if (props.status === "opening") return "Checking file…";
  if (!fileMeta.value) return "File unavailable";
  const { name, size } = fileMeta.value;
  return `${name} · ${formatBytes(size)} · OPFS`;
});

const readFile = async (db) => {
  const { filename, version } = await activeFile(db, props.dbName);
  const root = await navigator.storage.getDirectory();
  const directory = await root.getDirectoryHandle(props.dbName);
  const versions = await directory.getDirectoryHandle("versions");
  const handle = await versions.getFileHandle(filename);
  return { file: await handle.getFile(), version };
};

const refresh = async (db) => {
  try {
    const { file } = await readFile(db);
    fileMeta.value = { name: file.name, size: file.size };
    statusText.value = "";
  } catch {
    fileMeta.value = null;
    statusText.value = "Unable to read file details from OPFS.";
  }
};

const downloadDb = async () => {
  const db = window.sqlite?.[props.dbName];
  if (!db || isDownloading.value) return;
  isDownloading.value = true;
  statusText.value = "";
  try {
    const snapshot = typeof db.export === "function";
    const { file, version } = snapshot
      ? { file: await db.export() }
      : await readFile(db);
    const current = await activeFile(db, props.dbName);
    if (
      window.sqlite?.[props.dbName] !== db ||
      (snapshot
        ? file.name !== `${props.dbName}-${current.version}.sqlite3`
        : current.filename !== file.name)
    )
      throw new Error("The active version changed. Download again.");
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = snapshot
      ? file.name
      : `${props.dbName}-${version}.sqlite3`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    statusText.value = err?.message || "Download failed.";
  } finally {
    isDownloading.value = false;
  }
};

const pulse = () =>
  icon.value
    .animate?.(
      [
        { transform: "rotate(-6deg)" },
        { transform: "translateY(-3px) rotate(2deg) scale(1.08)" },
        { transform: "rotate(-6deg)" },
      ],
      { duration: 240, easing: "ease-in-out" },
    )
    .finished.catch((error) => {
      if (error.name !== "AbortError") throw error;
    });

defineExpose({ refresh, pulse });
</script>

<template>
  <section class="database" aria-label="Browser database">
    <header>
      <svg
        ref="icon"
        class="db-sketch"
        viewBox="0 0 54 56"
        fill="#a9decb"
        stroke="#292d28"
        stroke-width="2.3"
        aria-hidden="true"
      >
        <path d="M5 12Q5 29 6 43C6 54 48 54 48 42L49 12Z" />
        <path d="M5 22c1 10 43 10 44-1M6 32c1 10 41 10 42-1" fill="none" />
        <path d="M5 12C5 1 48 1 49 11S5 23 5 12Z" fill="#dcf6ea" />
        <path d="M12 20v1.5m.2 8.5v1.5m.3 8.5v1.5" stroke-width="2.9" />
      </svg>
      <div class="fileinfo">
        <h2>SQLite database</h2>
        <div class="filename">{{ displayFilename }}</div>
      </div>
      <div class="tools">
        <button
          type="button"
          class="reset"
          title="Reset users table"
          aria-label="Reset users table"
          :disabled="busy || status !== 'ready' || !fileMeta"
          @click="$emit('reset', fileMeta.name)"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 4v6h6M3.5 10A9 9 0 1 1 4 16" />
          </svg>
          Reset
        </button>
        <button
          type="button"
          title="Download database"
          aria-label="Download database"
          :disabled="busy || status !== 'ready' || !fileMeta || isDownloading"
          @click="downloadDb"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2v13m-5-5 5 5 5-5M3 16v4q9 1 18 0v-4" />
          </svg>
        </button>
      </div>
    </header>
    <p v-if="statusText" role="alert">{{ statusText }}</p>
    <slot />
    <footer :class="stage">
      <div class="local">
        <svg viewBox="0 0 42 42" aria-hidden="true">
          <path d="M3 7Q21 6 38 7L39 34Q20 35 3 34Z" fill="#fffdf6" />
          <path d="M3 15H38M8 11h.1m4 0h.1m4 0h.1" />
          <path d="M14 25l5 5 10-11" stroke="#196648" stroke-width="3" />
        </svg>
        <strong>{{
          fileMeta ? "Saved in this browser" : "Browser storage"
        }}</strong>
      </div>
      <div class="persistent">
        <svg viewBox="0 0 42 42" aria-hidden="true">
          <path v-if="stage === 'reopening'" d="M36 21a15 15 0 1 1-15-15" />
          <g v-else>
            <path d="M8 4 25 3 34 12 33 38 8 39Z" fill="#fffdf6" />
            <path d="M25 4v9l8-1" />
            <path d="M14 24l5 5 9-11" stroke="#196648" stroke-width="3" />
          </g>
        </svg>
        <strong>{{
          stage === "reopening" ? "Reopening file…" : "Survives page reloads"
        }}</strong>
      </div>
    </footer>
  </section>
</template>
<style scoped>
.database {
  min-width: 0;
  color: #252b27;
  background: #fdfbf6;
  overflow: hidden;
  border: 2px solid #292d28;
  border-radius: 12px 10px 13px 9px;
  box-shadow: 4px 5px #252b2721;
}
header,
footer,
footer > div,
button {
  display: flex;
  align-items: center;
}
header {
  height: 62px;
  padding: 0 12px 0 17px;
  gap: 13px;
  border-bottom: 2px solid #292d28;
}
.db-sketch {
  width: 48px;
  height: 54px;
  flex-shrink: 0;
  transform: rotate(-6deg);
}
.fileinfo {
  flex: 1;
  min-width: 0;
}
h2 {
  font:
    700 21px/1.2 Kalam,
    cursive;
  letter-spacing: -0.02em;
}
.filename {
  font: 500 12px/1.4 var(--vp-font-family-mono);
  color: #505852;
  margin-top: 3px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.tools {
  display: flex;
  gap: 2px;
}
button {
  width: 40px;
  height: 40px;
  justify-content: center;
  border-radius: 7px;
}
button:hover:enabled {
  color: #156348;
  background: #d8f3e6;
}
button:disabled {
  opacity: 0.4;
}
button:focus-visible {
  outline: 2px solid #186044;
  outline-offset: -2px;
}
.reset {
  width: auto;
  padding: 0 8px;
  gap: 5px;
  font: 600 14px var(--vp-font-family-base);
  color: #983e29;
}
.reset:hover:enabled {
  color: #983e29;
  background: #ffe9e1;
}
p {
  font-size: 13px;
  text-align: center;
}
footer {
  border-top: 2px solid #292d28;
}
footer > div {
  flex: 1;
  justify-content: center;
  gap: 8px;
  height: 62px;
  transition: background 0.35s;
}
.local {
  background: #dcf4e9;
}
.persistent {
  background: #fff1ca;
  border-left: 1.5px solid #292d28;
}
.saved .local {
  background: #bfead6;
}
.restored .persistent {
  background: #ffe299;
}
strong {
  font:
    700 17px/1.25 Kalam,
    cursive;
  letter-spacing: -0.025em;
}
svg {
  stroke-linecap: round;
  stroke-linejoin: round;
}
footer svg,
button svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
}
footer svg {
  width: 28px;
  flex-shrink: 0;
}
@media (prefers-reduced-motion: no-preference) {
  .reopening .persistent svg {
    animation: spin 0.85s linear infinite;
  }
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (max-width: 1110px) {
  footer svg {
    width: 24px;
  }
  strong {
    font-size: 15px;
  }
}
@media (max-width: 530px) {
  header {
    gap: 9px;
    height: 64px;
    padding: 0 7px 0 13px;
  }
  .db-sketch {
    width: 37px;
    height: 42px;
  }
  h2 {
    font-size: 18px;
  }
  .filename {
    font-size: 11px;
  }
  footer > div {
    height: 55px;
    gap: 5px;
  }
  strong {
    max-width: 105px;
    text-wrap: balance;
  }
}
@media (max-width: 455px), (min-width: 991px) and (max-width: 1120px) {
  .reset {
    padding: 0 4px;
    font-size: 13px;
  }
  header {
    padding-inline: 10px 4px;
    gap: 6px;
  }
  .filename {
    font-size: 11px;
  }
}
@media (max-width: 410px), (min-width: 991px) and (max-width: 1025px) {
  .reset svg {
    display: none;
  }
}
@media (max-width: 380px) {
  header {
    gap: 5px;
    padding: 0 4px 0 8px;
  }
  .db-sketch {
    width: 30px;
  }
  .filename {
    font-size: 10px;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  strong {
    font-size: 14px;
    max-width: 96px;
  }
}
</style>
