<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";

const props = defineProps({
  status: String,
  dbName: { type: String, default: "local-demo" },
});

const expanded = ref(true);
let compact;
const updateLayout = () => {
  expanded.value = !compact.matches;
};
onMounted(() => {
  compact = window.matchMedia("(max-width: 990px)");
  updateLayout();
  compact.addEventListener("change", updateLayout);
});
onUnmounted(() => compact.removeEventListener("change", updateLayout));
const isDownloading = ref(false);
const sqliteHandle = ref(null);
const fileMeta = ref({
  name: "File unavailable",
  size: null,
});
const statusText = ref("");

const dbDirName = computed(() => `${props.dbName}.sqlite3`);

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
  const sizeLabel =
    fileMeta.value.size === null
      ? ""
      : ` (${formatBytes(fileMeta.value.size)})`;
  return `${fileMeta.value.name}${sizeLabel}`;
});

// Read the active file from SQLite so an older or unfinished migration
// cannot make the download point at the wrong database.
const refresh = async (db) => {
  try {
    const [main] = await db.query(
      "SELECT file FROM pragma_database_list WHERE name = 'main'",
    );
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(dbDirName.value);
    const handle = await dir.getFileHandle(main.file.split("/").pop());
    const file = await handle.getFile();
    sqliteHandle.value = handle;
    fileMeta.value = { name: file.name, size: file.size };
    statusText.value = "";
  } catch {
    sqliteHandle.value = null;
    fileMeta.value = { name: "File unavailable", size: null };
    statusText.value = "Unable to read file details from OPFS.";
  }
};

const downloadDb = async () => {
  if (!sqliteHandle.value || isDownloading.value) return;
  isDownloading.value = true;
  statusText.value = "";
  try {
    const file = await sqliteHandle.value.getFile();
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    statusText.value = err?.message || "Download failed.";
  } finally {
    isDownloading.value = false;
  }
};

defineExpose({
  refresh,
});
</script>

<template>
  <div class="opfs-view">
    <button
      type="button"
      class="toggle"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <i class="fa-regular fa-folder-open" aria-hidden="true"></i> Local
      database file
      <i
        :class="['fa-solid', expanded ? 'fa-chevron-up' : 'fa-chevron-down']"
        aria-hidden="true"
      ></i>
    </button>
    <div v-show="expanded" class="folder-svg-container">
      <!-- Hand-drawn Folder Shape SVG -->
      <svg viewBox="0 0 300 180" preserveAspectRatio="none" class="folder-bg">
        <path
          d="M2,20 L2,178 L298,178 L298,20 L130,20 L110,2 L20,2 L2,20 Z"
          fill="#fdfbf6"
          stroke="#2d2d2d"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <!-- Optional: Line to separate tab visual -->
        <path d="M2,20 L298,20" stroke="#2d2d2d" stroke-width="2" />
      </svg>

      <div class="folder-content">
        <div class="folder-header">
          <i class="fa-regular fa-folder-open"></i>
          <span>Local storage (OPFS)</span>
        </div>
        <div class="folder-subtitle">{{ dbDirName }}/</div>
        <div class="file-list">
          <div class="file-item">
            <i class="fa-solid fa-file-code"></i>
            <span class="filename">{{ displayFilename }}</span>
            <button
              class="download-btn"
              title="Download database"
              aria-label="Download database"
              :disabled="!sqliteHandle || isDownloading"
              @click="downloadDb"
            >
              <i class="fa-solid fa-download"></i>
              <span v-if="isDownloading" class="download-text">...</span>
            </button>
          </div>
          <p v-if="statusText" class="status-hint">{{ statusText }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url("/font-awesome/all.min.css");

.opfs-view {
  width: 100%;
  padding-right: 6%;
  min-width: 0;
  overflow-wrap: anywhere;
  position: relative;
  z-index: 10;
  background: var(--vp-c-bg);
}

.folder-svg-container {
  position: relative;
  width: 100%;
}

.folder-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  filter: drop-shadow(3px 3px 0 rgba(0, 0, 0, 0.1));
}

.folder-content {
  position: relative;
  z-index: 1;
  padding: 24px 15px 15px;
  display: flex;
  flex-direction: column;
}

.folder-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  color: #2d2d2d;
  font-family: "Kalam", cursive;
}

.folder-subtitle {
  margin-top: 4px;
  font-size: 13px;
  color: #504e47;
  font-family: var(--vp-font-family-mono);
}

.file-list {
  margin-top: 8px;
  background: #fff;
  border-radius: 8px;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: #f3f0e7;
  border-radius: 6px;
  font-size: 13px;
  color: #1f1f1f;
  border: 1px solid #2d2d2d; /* Thinner border for item */
}

.filename {
  flex-grow: 1;
  font-family: monospace;
}

.download-btn {
  background: #d9f2d0;
  border: 2px solid #2d2d2d;
  color: #19551d;
  cursor: pointer;
  width: 40px;
  min-height: 40px;
  flex-shrink: 0;
  border-radius: 6px;
  transition: transform 0.08s ease;
}

.download-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.download-btn:focus-visible {
  outline: 2px solid #174eb9;
  outline-offset: 1px;
}
.download-btn:hover:not(:disabled) {
  background: #c1e7b1;
}

.status-hint {
  margin-top: 6px;
  font-size: 12px;
  color: #555;
}
.toggle {
  display: none;
}
@media (max-width: 990px) {
  .opfs-view {
    padding-right: 0;
  }
  .toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    font-size: 14px;
    font-weight: 600;
    color: var(--vp-c-brand-1);
  }
}
</style>
