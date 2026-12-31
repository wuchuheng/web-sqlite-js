<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import {
  activeFile,
  createUsers,
  openDemoDatabase,
  runDatabaseWork,
  seedUsers,
} from "./home-demo/database-work";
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
    sql: "INSERT INTO users\n  (id, username, email)\nVALUES\n  (3, 'Andy', 'andy@example.com');",
    verb: "inserted",
  },
  {
    preset: "update",
    sql: "UPDATE users\nSET username = 'Alex',\n    email = 'alex@example.com'\nWHERE id = 3;",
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
const stage = ref("opening");
const feedback = computed(() => {
  if (errorMsg.value) return "Stopped";
  if (isProcessing.value) return "Running…";
  if (stage.value === "restored") return "Reopened";
  if (stage.value === "reopening") return "Reopening…";
  if (stage.value !== "saved") return "";
  if (practice.value) return "Done";
  const count =
    operation.value.preset === "select"
      ? resultTable.value.length
      : changes.value;
  return `${count} ${count === 1 ? "row" : "rows"} ${operation.value.verb}`;
});
const reducedMotion = ref(false);
const playground = ref(null);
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

const setupUsers = (session, resetFile) =>
  session.db.transaction(async (tx) => {
    const { filename } = await activeFile(tx, session.name);
    if (resetFile && filename !== resetFile)
      throw new Error(
        "The active version changed. Review it before resetting.",
      );
    const existing = await tx.query(
      "SELECT 1 FROM sqlite_master WHERE type='table' AND name='users' COLLATE NOCASE",
    );
    if (existing.length && !resetFile) return;
    if (!existing.length) {
      await tx.exec(createUsers);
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
      await tx.exec("DELETE FROM main.users");
    }
    await tx.exec(seedUsers);
  });

// Refresh external changes with reads only. Never rerun the user's editor text.
const observeChanges = (session) => {
  const db = session.db;
  session.unsubscribe = db.onChange(() => {
    if (session !== active || isProcessing.value || session.refreshQueued)
      return;
    session.refreshQueued = true;
    void runDatabaseWork(async () => {
      session.refreshQueued = false;
      if (session !== active || session.db !== db) return;
      await opfsRef.value?.refresh(db);
      await refreshSchema(session);
      if (session !== active || !session.showUsers) return;
      const rows = schema.value.users?.includes("id")
        ? await db.query(SELECT_USERS)
        : [];
      if (session === active) resultTable.value = rows;
    }).catch((error) => {
      if (session === active && session.db === db)
        errorMsg.value = error.message;
    });
  });
};

const disconnect = () => {
  const previous = active;
  active = null;
  if (previous) {
    previous.unsubscribe?.();
    runDatabaseWork(() => previous.db?.close()).catch((error) => {
      console.error("Could not close the example database", error);
    });
  }
};

const execute = async (session, sql, resetFile) => {
  if (
    session !== active ||
    !sql ||
    status.value !== "ready" ||
    isProcessing.value
  )
    return;
  isProcessing.value = true;
  errorMsg.value = "";
  await runDatabaseWork(async () => {
    if (session !== active) return;
    const { db } = session;
    try {
      const read = /^SELECT\b/i.test(sql);
      let changed = 0;
      if (resetFile) await setupUsers(session, resetFile);
      else if (!read) changed = Number((await db.exec(sql)).changes ?? 0);
      const rows = await db.query(read ? sql : SELECT_USERS);
      if (session !== active) return;
      session.showUsers = !read || sql === SELECT_USERS;
      changes.value = changed;
      resultTable.value = rows;
      if (practice.value && (!read || resetFile)) await refreshSchema(session);
    } catch (error) {
      if (session === active) errorMsg.value = error.message;
    } finally {
      if (session === active) {
        await opfsRef.value?.refresh(session.db);
        if (session === active) isProcessing.value = false;
      }
    }
  });
};

const busy = computed(
  () =>
    isProcessing.value ||
    ["pressed", "sending", "executing", "reopening"].includes(stage.value),
);
const canRun = computed(
  () =>
    status.value === "ready" &&
    !busy.value &&
    (practice.value
      ? !!sqlInput.value.trim()
      : ["typing", "waiting"].includes(stage.value)),
);

// Run the statement that was visible on click, even if the user edits during the animation.
let pending;
const run = () => {
  if (!canRun.value) return;
  if (!practice.value) sqlInput.value = operation.value.sql;
  pending = sqlInput.value.trim();
  stage.value = "pressed";
};
const arrive = async () => {
  if (stage.value !== "sending") return;
  const session = active;
  stage.value = "executing";
  if (!reducedMotion.value) await opfsRef.value.pulse();
  if (session !== active) return;
  await execute(session, pending);
  if (session === active) stage.value = errorMsg.value ? "failed" : "saved";
};
const reopen = () => {
  const session = active;
  stage.value = "reopening";
  resultTable.value = [];
  void runDatabaseWork(async () => {
    try {
      if (session !== active) return;
      session.unsubscribe?.();
      await session.db.close();
      session.db = null;
      await new Promise((resolve) => setTimeout(resolve, 850));
      if (session !== active) return;
      session.db = await openDemoDatabase(session.name);
      if (session !== active) return;
      observeChanges(session);
      const rows = await session.db.query(SELECT_USERS);
      if (session !== active) return;
      resultTable.value = rows;
      await opfsRef.value.refresh(session.db);
      if (session === active) stage.value = "restored";
    } catch (error) {
      if (session === active) {
        status.value = "failed";
        errorMsg.value = error.message;
        stage.value = "failed";
      }
    }
  });
};
const nextStatement = () => {
  step.value = (step.value + 1) % PLAYBACK.length;
  sqlInput.value = reducedMotion.value ? operation.value.sql : "";
  stage.value = reducedMotion.value ? "waiting" : "typing";
};

// Schedule only the next animation step so mode changes and pausing cancel its timer.
watch(
  [stage, sqlInput, practice, paused, visible, status, errorMsg],
  (_, _old, cleanup) => {
    const after = (ms, action) => {
      const timer = setTimeout(action, ms);
      cleanup(() => clearTimeout(timer));
    };
    if (stage.value === "pressed")
      return after(
        reducedMotion.value ? 0 : 150,
        () => (stage.value = "sending"),
      );
    if (
      practice.value ||
      paused.value ||
      !visible.value ||
      errorMsg.value ||
      status.value !== "ready"
    )
      return;
    if (stage.value === "typing") {
      const text = operation.value.sql;
      if (sqlInput.value === text) stage.value = "waiting";
      else
        after(
          25,
          () => (sqlInput.value = text.slice(0, sqlInput.value.length + 1)),
        );
    } else if (stage.value === "waiting") after(500, run);
    else if (stage.value === "saved" && step.value === 1) after(2300, reopen);
    else if (stage.value === "saved" || stage.value === "restored")
      after(2300, nextStatement);
  },
);
const switchMode = (usePractice) => {
  if (active && practice.value === usePractice && status.value !== "failed")
    return;
  disconnect();
  practice.value = usePractice;
  step.value = 0;
  stage.value = "opening";
  paused.value = reducedMotion.value;
  const session = { name: dbName.value, showUsers: true };
  active = session;
  status.value = "opening";
  resultTable.value = [];
  errorMsg.value = "";
  schema.value = {};
  isProcessing.value = false;
  sqlInput.value = SELECT_USERS;
  void runDatabaseWork(async () => {
    try {
      if (session !== active) return;
      if (!navigator.storage?.getDirectory)
        throw new Error("OPFS is unavailable in this browser.");
      session.db = await openDemoDatabase(session.name);
      if (session !== active) return;
      if (usePractice) await setupUsers(session);
      else {
        const info = await session.db.devTool.getInfo();
        if (session === active && info.mode === "dev") paused.value = true;
      }
      if (session !== active) return;
      observeChanges(session);
      const rows = await session.db.query(SELECT_USERS);
      await refreshSchema(session);
      if (session !== active) return;
      resultTable.value = rows;
      await nextTick();
      if (session !== active) return;
      await opfsRef.value.refresh(session.db);
      if (session !== active) return;
      status.value = "ready";
      stage.value = "ready";
      if (!usePractice) {
        // Continue from the row on disk so a reload never repeats the INSERT.
        const saved = rows.find((row) => row.id === 3);
        if (saved) {
          if (saved.username === "Andy" && saved.email === "andy@example.com")
            step.value = 1;
          else if (
            saved.username === "Alex" &&
            saved.email === "alex@example.com"
          )
            step.value = 2;
          else {
            errorMsg.value =
              "Playback stopped to protect an existing user with ID 3.";
            return;
          }
          sqlInput.value = SELECT_USERS;
          stage.value = "restored";
        } else nextStatement();
      }
    } catch (error) {
      if (session !== active) return;
      status.value = "failed";
      errorMsg.value = error.message;
    }
  });
};

const sampleInsert =
  "INSERT INTO users (username, email)\nVALUES ('Sam', 'sam@example.com');";
const loadInsert = () => {
  const current = sqlInput.value.trim();
  if (
    current &&
    current !== SELECT_USERS &&
    current !== sampleInsert &&
    !window.confirm("Replace your SQL in the editor with the sample INSERT?")
  )
    return;
  sqlInput.value = sampleInsert;
  nextTick(() => consoleRef.value?.focus());
};

const tryLive = () => {
  if (practice.value) return;
  history.replaceState(history.state, "", "#practice");
  switchMode(true);
  loadInsert();
};

const replay = () => {
  if (location.hash === "#practice")
    history.replaceState(history.state, "", "#playground");
  switchMode(false);
  paused.value = false;
};

const resetUsers = async (filename) => {
  if (busy.value || status.value !== "ready") return;
  const target = practice.value ? "practice" : "demo";
  if (
    !window.confirm(
      `Replace all rows in the ${target} users table (${dbName.value}/versions/${filename}) with the two sample rows?`,
    )
  )
    return;
  const session = active;
  stage.value = "resetting";
  step.value = 0;
  sqlInput.value = SELECT_USERS;
  await execute(session, SELECT_USERS, filename);
  if (session === active) stage.value = errorMsg.value ? "failed" : "saved";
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
  switchMode(location.hash === "#practice" || reducedMotion.value);
  if (["#practice", "#playground"].includes(location.hash)) {
    playground.value.scrollIntoView({ block: "start" });
  }
});

onUnmounted(() => {
  disconnect();
  observer?.disconnect();
  motion?.removeEventListener("change", updateMotion);
});
</script>

<template>
  <main class="demo-container">
    <HeroHeader />

    <section id="playground" ref="playground" aria-label="SQLite playground">
      <div class="main-flow">
        <SqlConsole
          ref="consoleRef"
          v-model="sqlInput"
          :can-run="canRun"
          :demo="!practice"
          :paused="paused"
          :stage="stage"
          :feedback="feedback"
          :error-msg="errorMsg"
          @toggle-pause="paused = !paused"
          :schema="schema"
          @execute="run"
          @replay="replay"
          @user-input="tryLive"
        />
        <WorkerConnector :animate="stage === 'sending'" @arrived="arrive" />
        <OpfsExplorer
          :key="dbName"
          ref="opfsRef"
          :db-name="dbName"
          :status="status"
          :stage="stage"
          :busy="busy"
          @reset="resetUsers"
        >
          <ResultTable
            :data="resultTable"
            :demo="!practice"
            :operation="operation.preset"
            :status="stage === 'reopening' ? 'opening' : status"
            :error="!!errorMsg"
          />
        </OpfsExplorer>
      </div>
      <div v-if="status === 'failed'" class="demo-status" role="status">
        Database unavailable.
        <a v-if="errorMsg.includes('OPFS')" href="/troubleshooting.html#storage"
          >Check browser storage</a
        >
        <a v-else href="/troubleshooting.html#sharedarraybuffer"
          >Check your setup</a
        >
      </div>
      <p v-else-if="practice" class="demo-status">
        <button type="button" :disabled="busy" @click="loadInsert">
          Load sample INSERT
        </button>
        replaces the editor text. Change Sam to a name you’ll recognize, choose
        <strong>Run SQL</strong> once, then reload to find your row.
      </p>
      <p v-else class="demo-status">
        Watch Andy’s row return when the database reopens. Choose
        <strong>Try it live</strong> to save a row in your own practice file.
      </p>
    </section>
    <TechStackFooter />
  </main>
</template>

<style scoped>
@import url("/fonts/google-fonts.css");

.demo-container {
  width: 100%;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 46px;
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

.demo-status {
  margin-top: 18px;
  font-size: 15px;
  text-align: center;
}
.demo-status a,
.demo-status button {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.main-flow {
  display: grid;
  align-items: center;
  position: relative;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr) 178px minmax(0, 1fr);
}
@media (max-width: 990px) {
  .main-flow {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
    margin: auto;
    max-width: 620px;
  }
}
@media (max-width: 600px) {
  .demo-container {
    padding: 14px;
    gap: 24px;
  }
}

/* Let the homepage reflow below VitePress's default 320px minimum. */
@media (max-width: 319px) {
  :global(body:has(.VPHome)) {
    min-width: 0;
  }
}
@media (max-width: 269px) {
  :global(body:has(.VPHome) .VPNavBar .wrapper) {
    padding-inline: 4px;
  }
  :global(body:has(.VPHome) .VPNavBarTitle .title) {
    font-size: 14px;
  }
  .main-flow :deep(.worker span) {
    font-size: 15px;
  }
}
</style>
