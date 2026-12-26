<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from "vue";
import { EditorView, basicSetup } from "codemirror";
import { sql, SQLite } from "@codemirror/lang-sql";
import {
  EditorState,
  Compartment,
  Prec,
  Transaction,
  EditorSelection,
} from "@codemirror/state";
import { snippetCompletion, completeFromList } from "@codemirror/autocomplete";
import { keymap } from "@codemirror/view";

const props = defineProps({
  modelValue: String,
  isProcessing: Boolean,
  canRun: Boolean,
  demo: Boolean,
  progress: String,
  feedback: String,
  paused: Boolean,
  errorMsg: String,
  schema: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits([
  "update:modelValue",
  "execute",
  "user-input",
  "toggle-pause",
]);

const presets = {
  select: "SELECT * FROM users ORDER BY id",
  insert:
    "INSERT INTO users (username, email) VALUES ('baz', 'baz@domain.com');",
  update: "UPDATE users SET email = 'new@domain.com' WHERE id = 2;",
  delete: "DELETE FROM users WHERE id = 1;",
};

const tabIcons = {
  select: "M5 10h14M5 15h14M12 10v9M5 5h14v14H5z",
  insert: "M12 5v14M5 12h14",
  update: "M4 20l1-5L16 4l4 4L9 19zM13 7l4 4",
  delete: "M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
};
const activePreset = ref("select");
const toolbarRef = ref(null);
const tabRefs = ref({});
const tabWidths = ref({});
const maskStyle = ref({
  left: "0px",
  width: "0px",
});

const editorContainer = ref(null);
let view = null;
const sqlConfig = new Compartment();

const sqlSnippets = [
  snippetCompletion("INSERT INTO ${table} (${columns}) VALUES (${values});", {
    label: "INSERT",
    detail: "Insert template",
    type: "keyword",
  }),
  snippetCompletion(
    "UPDATE ${table} SET ${column} = ${value} WHERE ${condition};",
    {
      label: "UPDATE",
      detail: "Update template",
      type: "keyword",
    },
  ),
  snippetCompletion("DELETE FROM ${table} WHERE ${condition};", {
    label: "DELETE",
    detail: "Delete template",
    type: "keyword",
  }),
  snippetCompletion(
    "CREATE TABLE ${name} (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  ${column} TEXT\n);",
    {
      label: "CREATE TABLE",
      detail: "Create table template",
      type: "keyword",
    },
  ),
  snippetCompletion("SELECT * FROM ${table} WHERE ${condition};", {
    label: "SELECT",
    detail: "Select template",
    type: "keyword",
  }),
];

const myTheme = EditorView.theme(
  {
    "&": {
      height: "clamp(120px, 20vw, 156px)",
      color: "#1f1f1f",
      backgroundColor: "#fdfbf6",
    },
    ".cm-content": {
      fontFamily: "var(--vp-font-family-mono)",
      fontSize: "15px",
      lineHeight: "1.45",
      padding: "12px 10px",
      caretColor: "#2d2d2d",
    },
    "&.cm-focused .cm-cursor": {
      borderLeftColor: "#2d2d2d",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "#c6f0b3 !important",
      },
    ".cm-gutters": {
      backgroundColor: "#fdfbf6",
      color: "#2d2d2d",
      border: "none",
      display: "none",
    },
    ".cm-activeLine": {
      backgroundColor: "transparent",
    },
    ".cm-tooltip": {
      backgroundColor: "#fdfbf6",
      border: "2px solid #2d2d2d",
      borderRadius: "8px",
      boxShadow: "4px 4px 0 rgba(0,0,0,0.1)",
      fontFamily: "var(--vp-font-family-mono)",
    },
    ".cm-tooltip-autocomplete > ul > li": {
      padding: "4px 8px",
    },
    ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
      backgroundColor: "#c6f0b3",
      color: "#2d2d2d",
    },
  },
  { dark: false },
);

const updateMask = () => {
  const el = tabRefs.value[activePreset.value];
  if (el) {
    maskStyle.value = {
      left: `${el.offsetLeft}px`,
      width: `${el.offsetWidth}px`,
    };
  }
  Object.keys(tabRefs.value).forEach((key) => {
    if (tabRefs.value[key]) {
      tabWidths.value[key] = tabRefs.value[key].offsetWidth;
    }
  });
};

const getTabPath = (width) => {
  const slant = 12;
  const height = 40;
  const strokeWidth = 2;
  const topY = strokeWidth;
  const bottomY = height;
  return `M 0,${bottomY} L ${slant},${topY} L ${
    width - slant
  },${topY} L ${width},${bottomY}`;
};

const setPreset = (action, manual = true) => {
  activePreset.value = action;
  if (manual) {
    emit("user-input");
    emit("update:modelValue", presets[action]);
  }
  nextTick(updateMask);
};

const handleExecute = () => {
  if (props.canRun && props.modelValue.trim()) emit("execute");
};

let resizeObserver = null;
onMounted(() => {
  // Init CodeMirror
  const startState = EditorState.create({
    doc: props.modelValue,
    extensions: [
      Prec.highest(
        keymap.of([
          {
            key: "Mod-Enter",
            run: () => {
              handleExecute();
              return true;
            },
          },
        ]),
      ),
      basicSetup,
      sqlConfig.of(
        sql({
          dialect: SQLite,
          schema: props.schema,
          upperCaseKeywords: true,
        }),
      ),
      // Add snippets as a custom completion source
      SQLite.language.data.of({
        autocomplete: completeFromList(sqlSnippets),
      }),
      EditorView.contentAttributes.of({ "aria-label": "SQL editor" }),
      EditorView.lineWrapping,
      myTheme,
      EditorView.updateListener.of((update) => {
        if (!update.docChanged) return;
        const sql = update.state.doc.toString();
        if (sql === props.modelValue) return;
        emit("user-input");
        emit("update:modelValue", sql);
      }),
    ],
  });

  view = new EditorView({
    state: startState,
    parent: editorContainer.value,
  });

  if (typeof window !== "undefined" && toolbarRef.value) {
    resizeObserver = new ResizeObserver(() => {
      updateMask();
    });
    resizeObserver.observe(toolbarRef.value);
  }

  nextTick(() => {
    setTimeout(updateMask, 100);
  });
});

onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
  if (view) {
    view.destroy();
  }
});

watch(
  () => props.modelValue,
  (newVal) => {
    if (view && newVal !== view.state.doc.toString()) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: newVal || "" },
        selection: EditorSelection.cursor((newVal || "").length),
        annotations: Transaction.addToHistory.of(false),
      });
    }

    if (newVal !== presets[activePreset.value]) {
      const found = Object.keys(presets).find((key) => presets[key] === newVal);
      if (found) setPreset(found, false);
    }
  },
);

watch(
  () => props.schema,
  (newSchema) => {
    if (view) {
      view.dispatch({
        effects: sqlConfig.reconfigure(
          sql({
            dialect: SQLite,
            schema: newSchema,
            upperCaseKeywords: true,
          }),
        ),
      });
    }
  },
  { deep: true },
);

defineExpose({ setPreset });
</script>

<template>
  <section class="sql-window">
    <div class="window-header">
      <div class="traffic-lights">
        <span class="light red"></span>
        <span class="light yellow"></span>
        <span class="light green"></span>
      </div>
      <div class="window-title">SQL editor</div>
    </div>

    <div class="window-toolbar" ref="toolbarRef">
      <button
        v-for="(label, key) in {
          select: 'Select',
          insert: 'Insert',
          update: 'Update',
          delete: 'Delete',
        }"
        :key="key"
        type="button"
        class="tool-btn"
        :aria-pressed="activePreset === key"
        :class="{ active: activePreset === key }"
        :ref="(el) => (tabRefs[key] = el)"
        @click="setPreset(key)"
      >
        <svg
          class="tab-svg"
          :viewBox="`0 0 ${tabWidths[key] || 100} 40`"
          preserveAspectRatio="none"
        >
          <path :d="getTabPath(tabWidths[key] || 100)" class="tab-path" />
        </svg>
        <svg
          class="icon"
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path :d="tabIcons[key]" />
        </svg>
        {{ label }}
      </button>
      <div class="active-tab-mask" :style="maskStyle"></div>
    </div>

    <div
      class="window-content"
      @pointerdown="emit('user-input')"
      @focusin="emit('user-input')"
    >
      <div ref="editorContainer" class="sql-editor-mount"></div>
    </div>

    <div v-if="demo" class="window-footer">
      <button
        type="button"
        class="run"
        :disabled="!progress || !!errorMsg"
        @click="emit('toggle-pause')"
      >
        <i
          :class="['fa-solid', paused ? 'fa-play' : 'fa-pause']"
          aria-hidden="true"
        ></i>
        {{ paused ? "Resume" : "Pause" }}
      </button>
      <span v-if="progress" class="step"
        >{{ progress }} <span>·</span> {{ feedback }}</span
      >
      <span v-else>{{
        errorMsg ? "Demo unavailable" : "Opening database…"
      }}</span>
    </div>
    <div v-else class="window-footer">
      <button
        type="button"
        class="run"
        :disabled="!canRun || !modelValue.trim()"
        @click="handleExecute"
      >
        Run SQL
      </button>
      <span class="hint">{{
        isProcessing ? "Running…" : "Ctrl / ⌘ + Enter"
      }}</span>
    </div>
    <div v-if="errorMsg" class="error-banner" role="alert">{{ errorMsg }}</div>
  </section>
</template>

<style scoped>
@import url("/font-awesome/all.min.css");

.sql-window {
  width: 100%;
  max-width: 620px;
  background: #fdfbf6;
  border: 2px solid #2d2d2d;
  border-radius: 12px;
  box-shadow: 4px 5px 0 rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  z-index: 10;
}

.window-header {
  background: #fdfbf6;
  padding: 8px 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 2px solid #2d2d2d;
  position: relative;
  min-height: 36px;
}

.traffic-lights {
  position: absolute;
  left: 16px;
  display: flex;
  gap: 8px;
}

.light {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1.5px solid #2d2d2d;
}
.light.red {
  background-color: #f7c3c3;
}
.light.yellow {
  background-color: #f8e3a1;
}
.light.green {
  background-color: #c6f0b3;
}

.window-title {
  font-weight: 700;
  font-size: 16px;
  color: #2d2d2d;
  font-family: "Kalam", cursive;
}

.window-toolbar {
  padding: 8px 10px 0;
  border-bottom: 2px solid #2d2d2d;
  display: flex;
  background: #fdfbf6;
  position: relative;
  z-index: 1;
}

.tool-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: #2d2d2d;
  padding: 6px 14px;
  min-height: 40px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  position: relative;
  z-index: 4;
  margin-bottom: 0;
  flex: 1;
  justify-content: center;
}

.tab-svg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  overflow: visible;
}

.tab-path {
  fill: #fdfbf6;
  stroke: #2d2d2d;
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
  transition: fill 0.2s ease;
}

.tool-btn:hover .tab-path {
  fill: #f5f2e9;
}

.tool-btn.active .tab-path {
  fill: #d8f3e6;
}

.active-tab-mask {
  position: absolute;
  bottom: -2px;
  height: 2px;
  background: #d8f3e6;
  transition:
    left 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 2;
}
.tool-btn .icon {
  font-size: 14px;
}

.window-content {
  border-bottom: 2px solid #2d2d2d;
  background: #fdfbf6;
}

.sql-editor-mount :deep(.cm-editor) {
  outline: none;
}

.window-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: #fdfbf6;
  color: #2d2d2d;
  font-weight: 600;
}

.run {
  padding: 6px 20px;
  min-height: 44px;
  background: #d9f2d0;
  color: #173d20;
  border: 2px solid #2d2d2d;
  border-radius: 8px 6px 9px 7px;
  font: 600 14px var(--vp-font-family-base);
}
.window-footer {
  gap: 8px;
  font-size: 14px;
}
.run i {
  font-size: 12px;
  margin-right: 5px;
}
.step {
  font-variant-numeric: tabular-nums;
  color: #365e50;
}
.step span {
  padding-inline: 5px;
}
.run:hover:not(:disabled) {
  box-shadow: 2px 2px 0 #2d2d2d;
}
.run:disabled {
  background: #eeebe5;
  color: #605d56;
  cursor: not-allowed;
}
button:focus-visible,
.window-content:focus-within {
  outline: 2px solid #174eb9;
  outline-offset: -3px;
}
.hint {
  font: 13px var(--vp-font-family-mono);
}
@media (max-width: 520px) {
  .hint,
  .tool-btn .icon {
    display: none;
  }
  .window-toolbar {
    padding: 6px 4px 0;
  }
  .tool-btn {
    padding: 8px 3px;
    flex: 1;
    justify-content: center;
  }
  .traffic-lights {
    gap: 3px;
    left: 8px;
  }
  .window-footer {
    padding: 6px 10px;
    font-size: 13px;
  }
  .run {
    padding: 5px 12px;
  }
  .run:has(+ .hint) {
    width: 100%;
  }
  .tool-btn {
    font-size: 13px;
  }
  .step span {
    padding-inline: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .active-tab-mask,
  .tool-btn,
  .tab-path {
    transition: none;
  }
}

.error-banner {
  overflow-wrap: anywhere;
  background: #ffe8e0;
  color: #9c2600;
  padding: 6px 15px;
  font-size: 13px;
  border-top: 2px solid #2d2d2d;
}
</style>
