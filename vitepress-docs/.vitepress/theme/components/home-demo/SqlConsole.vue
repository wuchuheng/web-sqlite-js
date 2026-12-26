<script setup>
import { ref, onMounted, onUnmounted, watch } from "vue";
import { EditorView, basicSetup } from "codemirror";
import { syntaxHighlighting, HighlightStyle } from "@codemirror/language";
import { tags } from "@lezer/highlight";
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
  canRun: Boolean,
  demo: Boolean,
  stage: String,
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
  "replay",
]);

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
      height: "100%",
      color: "#1f1f1f",
      backgroundColor: "#fdfbf6",
    },
    ".cm-content": {
      fontFamily: "var(--vp-font-family-mono)",
      fontSize: "clamp(13px, 1.17vw, 16px)",
      lineHeight: "1.75",
      padding: "21px 15px",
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

onMounted(() => {
  const startState = EditorState.create({
    doc: props.modelValue,
    extensions: [
      Prec.highest(
        keymap.of([
          {
            key: "Mod-Enter",
            run: () => {
              if (props.canRun) emit("execute");
              return true;
            },
          },
        ]),
      ),
      basicSetup,
      syntaxHighlighting(
        HighlightStyle.define([
          { tag: tags.keyword, color: "#116347", fontWeight: "bold" },
          { tag: tags.string, color: "#a84127" },
          { tag: tags.number, color: "#4d5489" },
          { tag: tags.operator, color: "#555c56" },
        ]),
      ),
      sqlConfig.of(
        sql({
          dialect: SQLite,
          schema: props.schema,
          upperCaseKeywords: true,
        }),
      ),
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
});
onUnmounted(() => {
  view?.destroy();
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

defineExpose({ focus: () => view?.focus() });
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
      <button
        v-if="demo"
        type="button"
        class="pause"
        :aria-label="paused ? 'Resume' : 'Pause'"
        :title="paused ? 'Resume' : 'Pause'"
        @click="emit('toggle-pause')"
      >
        <i
          :class="['fa-solid', paused ? 'fa-play' : 'fa-pause']"
          aria-hidden="true"
        ></i>
      </button>
    </div>

    <div
      class="window-content"
      :class="{ typing: stage === 'typing' || stage === 'waiting' }"
      @pointerdown="emit('user-input')"
      @focusin="emit('user-input')"
    >
      <div ref="editorContainer" class="sql-editor-mount"></div>
    </div>

    <div class="window-footer">
      <button
        type="button"
        class="run"
        :class="{ pressed: stage === 'pressed' }"
        :disabled="!canRun"
        @click="emit('execute')"
      >
        <i class="fa-solid fa-play" aria-hidden="true"></i> Run SQL
      </button>
      <span class="step" :aria-live="demo ? 'off' : 'polite'">{{
        feedback
      }}</span>
      <button
        type="button"
        class="switch"
        @click="emit(demo ? 'user-input' : 'replay')"
      >
        {{ demo ? "Try it live" : "Replay demo" }}
        <i
          :class="['fa-solid', demo ? 'fa-arrow-right' : 'fa-circle-play']"
          aria-hidden="true"
        ></i>
      </button>
    </div>
    <div v-if="errorMsg" class="error-banner" role="alert">{{ errorMsg }}</div>
  </section>
</template>

<style scoped>
.sql-window {
  width: 100%;
  max-width: 620px;
  background: #fdfbf6;
  align-self: stretch;
  min-height: 314px;
  color: #252b27;
  border: 2px solid #292d28;
  border-radius: 12px;
  box-shadow: 4px 5px #252b2721;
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
  border-bottom: 2px solid #292d28;
  position: relative;
  height: 62px;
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
  font-size: 21px;
  color: #2d2d2d;
  font-family: "Kalam", cursive;
}

.window-content {
  flex: 1;
  min-height: 154px;
  position: relative;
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
  height: 62px;
  gap: 14px;
  padding: 8px 18px;
  font-size: 14px;
  background: #fdfbf6;
  color: #2d2d2d;
  font-weight: 600;
}

.run {
  background: #ace2c7;
  color: #252b27;
  box-shadow: 2px 2px #292d28;
  min-height: 40px;
  padding: 4px 14px;
  transition: transform 0.1s;
  border: 2px solid #2d2d2d;
  border-radius: 8px 6px 9px 7px;
  font: 600 14px var(--vp-font-family-base);
}
.run i {
  font-size: 12px;
  margin-right: 5px;
}
.step {
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  font-weight: 500;
  color: #59615b;
}
button:focus-visible,
.window-content:focus-within {
  outline: 2px solid #174eb9;
  outline-offset: -3px;
}
.error-banner {
  overflow-wrap: anywhere;
  background: #ffe8e0;
  color: #9c2600;
  padding: 6px 15px;
  font-size: 13px;
  border-top: 2px solid #2d2d2d;
}
.pause {
  position: absolute;
  right: 5px;
  width: 42px;
  height: 42px;
  font-size: 14px;
  color: #555c56;
}
.sql-editor-mount {
  position: absolute;
  inset: 0;
}
.run.pressed,
.run:active {
  transform: translate(2px, 2px);
  box-shadow: none;
}
.switch {
  margin-left: auto;
  color: #195b44;
  font-weight: 600;
  min-height: 42px;
}
.switch:hover {
  text-decoration: underline;
}
.switch i {
  margin-left: 4px;
  font-size: 12px;
}
@media (prefers-reduced-motion: no-preference) {
  .typing :deep(.cm-line:last-child::after) {
    content: "";
    border-left: 2px solid #186044;
    animation: blink 0.9s step-end infinite;
  }
}
@keyframes blink {
  50% {
    opacity: 0;
  }
}
@media (max-width: 990px) {
  .sql-window {
    min-height: 0;
  }
  .window-content {
    min-height: 135px;
  }
}
@media (max-width: 520px) {
  .window-header {
    height: 43px;
  }
  .window-title {
    font-size: 19px;
  }
  .window-footer {
    height: 57px;
    padding: 6px 11px;
    font-size: 13px;
    gap: 8px;
  }
  .window-content {
    min-height: 116px;
  }
  .sql-editor-mount :deep(.cm-content) {
    padding: 12px 6px;
    font-size: 12px;
  }
  .run {
    padding: 4px 10px;
    min-height: 36px;
    font-size: 13px;
  }
  .step {
    font-size: 11px;
  }
}
@media (max-width: 360px) {
  .step {
    display: none;
  }
}
</style>
