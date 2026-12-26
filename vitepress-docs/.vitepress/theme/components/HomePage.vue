<script>
// A new VitePress page can mount before the previous database has closed.
let databaseWork = Promise.resolve();
</script>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import SqlConsole from "./home-demo/SqlConsole.vue";
import WorkerConnector from "./home-demo/WorkerConnector.vue";
import ResultTable from "./home-demo/ResultTable.vue";
import OpfsExplorer from "./home-demo/OpfsExplorer.vue";
import TechStackFooter from "./home-demo/TechStackFooter.vue";
import HeroHeader from "./home-demo/HeroHeader.vue";

const SELECT_USERS = "SELECT * FROM users ORDER BY id";
const PLAYBACK = [
  { preset: "select", sql: SELECT_USERS, verb: "read" },
  {
    preset: "insert",
    sql: "INSERT INTO users (id, username, email)\nVALUES (3, 'Andy', 'andy@example.com');",
    verb: "inserted",
  },
  {
    preset: "update",
    sql: "UPDATE users\nSET username = 'Alex', email = 'alex@example.com'\nWHERE id = 3;",
    verb: "updated",
  },
  { preset: "delete", sql: "DELETE FROM users WHERE id = 3;", verb: "deleted" },
];
const step = ref(0);
const operation = computed(() => PLAYBACK[step.value]);
const changes = ref(0);
const paused = ref(false);
const visible = ref(false);
let observer;
const MODE_KEY = "web-sqlite-js:playground";
const practice = ref(false);
const dbName = computed(() =>
  practice.value ? "local-demo" : "local-playback",
);
const sqlInput = ref(SELECT_USERS);
const resultTable = ref([]);
const schema = ref({});
const isProcessing = ref(false);
const status = ref("opening");
const errorMsg = ref("");
const feedback = computed(() => {
  if (isProcessing.value) return "Running…";
  if (errorMsg.value) return "Stopped";
  const count =
    operation.value.preset === "select"
      ? resultTable.value.length
      : changes.value;
  return `${count} ${count === 1 ? "row" : "rows"} ${operation.value.verb}`;
});
const reducedMotion = ref(false);
const playground = ref(null);
const practiceButton = ref(null);
const consoleRef = ref(null);
const opfsRef = ref(null);
let active;
let motion;

const refreshSchema = async (session) => {
  const columns = await session.db.query(`
    SELECT m.name AS tableName, c.name AS columnName
    FROM sqlite_master m JOIN pragma_table_info(m.name) c
    WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%'
  `);
  const names = Object.create(null);
  for (const { tableName, columnName } of columns) {
    (names[tableName] ??= []).push(columnName);
  }
  if (active === session) schema.value = names;
};

const setupUsers = (db, reset = false) =>
  db.transaction(async (tx) => {
    const existing = await tx.query(
      "SELECT 1 FROM sqlite_master WHERE type='table' AND name='users' COLLATE NOCASE",
    );
    if (existing.length && !reset) return;
    if (!existing.length) {
      await tx.exec(
        "CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, email TEXT)",
      );
    } else {
      // A trigger or cascading foreign key could change other practice tables.
      const linked = await tx.query(`
        SELECT 1 FROM sqlite_master WHERE type='trigger' AND tbl_name='users' COLLATE NOCASE
        UNION ALL SELECT 1 FROM sqlite_temp_master WHERE type='trigger' AND tbl_name='users' COLLATE NOCASE
        UNION ALL SELECT 1 FROM sqlite_master m JOIN pragma_foreign_key_list(m.name) f
          WHERE m.type='table' AND f."table"='users' COLLATE NOCASE
        LIMIT 1
      `);
      if (linked.length)
        throw new Error(
          "Reset stopped. The users table has triggers or related tables.",
        );
      await tx.exec("DELETE FROM users");
    }
    await tx.exec(
      "INSERT INTO users (id, username, email) VALUES (1, 'foo', 'foo@domain.com'), (2, 'bar', 'bar@domain.com')",
    );
  });

const disconnect = () => {
  const previous = active;
  active = null;
  if (previous) {
    databaseWork = databaseWork
      .then(() => previous.db?.close())
      .catch((error) => {
        console.error("Could not close the example database", error);
      });
  }
};

const execute = async (session, sql, reset = false) => {
  if (
    session !== active ||
    !sql ||
    status.value !== "ready" ||
    isProcessing.value
  )
    return;
  isProcessing.value = true;
  errorMsg.value = "";
  databaseWork = databaseWork.then(async () => {
    if (session !== active) return;
    const { db } = session;
    try {
      const read = /^SELECT\b/i.test(sql);
      let changed = 0;
      if (reset) await setupUsers(db, true);
      else if (!read) changed = Number((await db.exec(sql)).changes ?? 0);
      const rows = await db.query(read ? sql : SELECT_USERS);
      if (session !== active) return;
      changes.value = changed;
      resultTable.value = rows;
      if (practice.value && (!read || reset)) await refreshSchema(session);
    } catch (error) {
      if (session === active) errorMsg.value = error.message;
    } finally {
      if (session === active) {
        await opfsRef.value?.refresh(session.db);
        if (session === active) isProcessing.value = false;
      }
    }
  });
  await databaseWork;
};

// Schedule only the next step. Pausing, switching databases and leaving the
// viewport all cancel the pending timer without interrupting a running query.
watch(
  [practice, paused, visible, status, isProcessing, errorMsg],
  (_, _previous, onCleanup) => {
    if (
      practice.value ||
      paused.value ||
      !visible.value ||
      status.value !== "ready" ||
      isProcessing.value ||
      errorMsg.value
    )
      return;
    const timer = setTimeout(() => {
      step.value = (step.value + 1) % PLAYBACK.length;
      const { preset, sql } = operation.value;
      consoleRef.value.setPreset(preset, false);
      sqlInput.value = sql;
      void execute(active, sql);
    }, 2600);
    onCleanup(() => clearTimeout(timer));
  },
);

const switchMode = (usePractice) => {
  if (active && practice.value === usePractice && status.value !== "failed")
    return;
  disconnect();
  practice.value = usePractice;
  step.value = 0;
  paused.value = reducedMotion.value;
  const session = { name: dbName.value };
  active = session;
  status.value = "opening";
  resultTable.value = [];
  errorMsg.value = "";
  schema.value = {};
  isProcessing.value = false;
  sqlInput.value = SELECT_USERS;
  try {
    sessionStorage.setItem(MODE_KEY, usePractice ? "practice" : "auto");
  } catch {
    // Browsers may block session storage independently of OPFS.
  }
  databaseWork = databaseWork.then(async () => {
    try {
      if (session !== active) return;
      if (!navigator.storage?.getDirectory)
        throw new Error("OPFS is unavailable in this browser.");
      const { openDB } = await import("web-sqlite-js");
      if (session !== active) return;
      session.db = await openDB(session.name);
      if (session !== active) return;
      await setupUsers(session.db, !usePractice);
      const rows = await session.db.query(SELECT_USERS);
      await refreshSchema(session);
      if (session !== active) return;
      resultTable.value = rows;
      await nextTick();
      if (session !== active) return;
      await opfsRef.value.refresh(session.db);
      if (session !== active) return;
      status.value = "ready";
    } catch (error) {
      if (session !== active) return;
      status.value = "failed";
      errorMsg.value = error.message;
    }
  });
};

const tryLive = () => {
  switchMode(true);
  practiceButton.value.focus({ preventScroll: true });
  playground.value.scrollIntoView({ block: "start" });
};

const runManual = () => {
  if (practice.value) void execute(active, sqlInput.value.trim());
};

const reload = () => window.location.reload();

const resetUsers = () => {
  if (
    !practice.value ||
    !window.confirm(
      "Replace all rows in the practice users table (local-demo) with the two sample rows?",
    )
  )
    return;
  sqlInput.value = SELECT_USERS;
  void execute(active, SELECT_USERS, true);
};

const updateMotion = () => {
  reducedMotion.value = motion.matches;
  if (motion.matches && active) switchMode(true);
};

onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    visible.value = entry.isIntersecting;
  });
  observer.observe(playground.value);
  motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  motion.addEventListener("change", updateMotion);
  updateMotion();
  let resume = false;
  try {
    resume = sessionStorage.getItem(MODE_KEY) === "practice";
  } catch {
    // The demo still works without remembering the selected mode.
  }
  if (location.hash === "#playground") tryLive();
  else switchMode(resume || reducedMotion.value);
});

onUnmounted(() => {
  disconnect();
  observer?.disconnect();
  motion?.removeEventListener("change", updateMotion);
});
</script>

<template>
  <div class="demo-container">
    <HeroHeader @try-live="tryLive" />

    <section id="playground" ref="playground" aria-label="SQLite playground">
      <div class="mode-picker" role="group" aria-label="Playground mode">
        <button
          type="button"
          :aria-pressed="!practice"
          @click="switchMode(false)"
        >
          Auto Demo
        </button>
        <button
          type="button"
          ref="practiceButton"
          :aria-pressed="practice"
          @click="switchMode(true)"
        >
          Playground
        </button>
      </div>
      <p class="instructions" v-if="practice">
        Use test data only. Choose <b>Insert</b>, run the SQL and check the new
        row. Reload to see it again.
      </p>
      <p class="instructions" v-else>
        Watch a row change in a separate demo database. Choose a SQL tab to try
        it yourself.
      </p>

      <div class="main-flow">
        <SqlConsole
          ref="consoleRef"
          v-model="sqlInput"
          :is-processing="isProcessing"
          :can-run="practice && status === 'ready' && !isProcessing"
          :demo="!practice"
          :paused="paused"
          :progress="
            status === 'ready' ? step + 1 + ' / ' + PLAYBACK.length : ''
          "
          :feedback="feedback"
          :error-msg="errorMsg"
          @toggle-pause="paused = !paused"
          :schema="schema"
          @execute="runManual"
          @user-input="switchMode(true)"
        />
        <WorkerConnector
          :key="step"
          :animate="!practice && status === 'ready'"
        />
        <div class="persistence-layer">
          <ResultTable
            :data="resultTable"
            :demo="!practice"
            :operation="operation.preset"
            :status="status"
            :error="!!errorMsg"
          />
          <OpfsExplorer
            :key="dbName"
            ref="opfsRef"
            :db-name="dbName"
            :status="status"
          />
        </div>
      </div>
      <div v-if="practice || status === 'failed'" class="demo-status">
        <span role="status">
          <template v-if="status === 'opening'">Opening database…</template>
          <template v-else-if="status === 'failed'">
            Database unavailable.
            <a
              v-if="errorMsg.includes('OPFS')"
              href="/troubleshooting.html#storage"
              >Check browser storage</a
            >
            <a v-else href="/troubleshooting.html#sharedarraybuffer"
              >Check your setup</a
            >
          </template>
          <template v-else>Practice database ready</template>
        </span>
        <template v-if="practice">
          <button type="button" :disabled="isProcessing" @click="reload">
            Reload
          </button>
          <button
            type="button"
            :disabled="status !== 'ready' || isProcessing"
            @click="resetUsers"
          >
            Reset
          </button>
        </template>
      </div>
    </section>
    <TechStackFooter />
  </div>
</template>

<style scoped>
@import url("/fonts/google-fonts.css");

.demo-container {
  width: 100%;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  color: var(--vp-c-text-1);
  font-family:
    "Kalam", "Patrick Hand", "Comic Neue", "Comic Sans MS", cursive, sans-serif;
}

#playground {
  width: 100%;
  max-width: 1160px;
  scroll-margin-top: 86px;
  font-family: var(--vp-font-family-base);
}

.mode-picker {
  display: flex;
  margin: auto;
  width: fit-content;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-alt);
  border-radius: 12px;
  padding: 4px;
}
.mode-picker button {
  font-weight: 600;
  font-size: 14px;
  min-height: 40px;
  padding: 0 20px;
  color: var(--vp-c-text-2);
  border-radius: 8px;
}
.mode-picker button[aria-pressed="true"] {
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-brand-1);
  box-shadow:
    0 1px 4px #252b272b,
    inset 0 0 0 1px var(--vp-c-divider);
}
.demo-status {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 12px;
}
.demo-status button {
  border-radius: 9px 7px 11px 8px;
  border: 2px solid currentColor;
  min-height: 44px;
}
button:hover:not(:disabled) {
  text-decoration: underline;
}
button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
button:focus-visible {
  outline: 3px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

.instructions,
.demo-status {
  font-size: 15px;
  text-align: center;
  line-height: 1.6;
}
.instructions {
  color: var(--vp-c-text-2);
  text-wrap: balance;
  margin: 12px auto 18px;
}
.demo-status {
  margin-top: 18px;
}
.demo-status a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
.demo-status button {
  font: 600 14px var(--vp-font-family-base);
  padding: 6px 12px;
}

.main-flow,
.persistence-layer {
  display: grid;
  align-items: center;
  position: relative;
  min-width: 0;
}
.main-flow {
  grid-template-columns: minmax(0, 1.12fr) 184px minmax(0, 1fr);
}
.persistence-layer {
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
}
@media (max-width: 990px) {
  .main-flow {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
    margin: auto;
    max-width: 620px;
  }
}
@media (max-width: 600px) {
  .demo-container {
    padding: 14px;
    gap: 24px;
  }
  .instructions {
    font-size: 14px;
    margin-bottom: 14px;
  }
}
</style>
