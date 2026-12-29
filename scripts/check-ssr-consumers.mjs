import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

assert(
  process.argv[2],
  "Usage: node scripts/check-ssr-consumers.mjs path/to/package.tgz",
);
const archive = resolve(process.argv[2]);
const headers = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};
const view = "CREATE VIEW visible_notes AS SELECT * FROM notes";
const releases = JSON.stringify([
  {
    version: "1.0.0",
    migrationSQL: `CREATE TABLE notes(id INTEGER PRIMARY KEY, body TEXT);
      CREATE TABLE audit(note INTEGER UNIQUE); ${view}`,
  },
]);
const editor = `
  type Note = { body: string };
  const db = useDb();
  const list = useQuery<Note>("SELECT body FROM visible_notes ORDER BY id");
  const selected = useFirst<Note>("SELECT body FROM notes WHERE id=?", [1]);
  const add = useExec<string>("INSERT INTO notes(body) VALUES (?)");
  const batch = useTransaction();
  async function retry() { await Promise.all([list.refresh(), selected.refresh()]) }
  async function save(value: string) {
    await add(value);
    try { await retry() } catch { /* Offer a read-only retry. */ }
  }
  async function edit(value: string) {
    try {
      await batch.transaction(async tx => {
        await tx.exec("UPDATE notes SET body=? WHERE id=1", [value]);
        await tx.exec("INSERT INTO audit VALUES(1)");
      });
    } catch { return }
    await retry();
  }
`;
const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: "1",
  NUXT_TELEMETRY_DISABLED: "1",
};

const next = {
  dependencies: {
    next: "16.1.6",
    react: "19.2.5",
    "react-dom": "19.2.5",
    "@types/react": "19.2.17",
    "@types/react-dom": "19.2.4",
    "@types/node": "22",
  },
  files: {
    "tsconfig.json": JSON.stringify({
      compilerOptions: { strict: true, moduleResolution: "bundler" },
    }),
    "next.config.mjs": `export default {
      experimental: { cpus: 2 },
      async headers() {
        return [{ source: "/:path*", headers: ${JSON.stringify(Object.entries(headers).map(([key, value]) => ({ key, value })))} }];
      }
    }`,
    "app/layout.tsx": `import { SqlProvider } from "web-sqlite-js/react";
      export const dynamic = "force-dynamic";
      export default function Layout({children}: { children: React.ReactNode }) {
        return <html><body><SqlProvider db="notes" releases={${releases}}>{children}</SqlProvider></body></html>;
      }`,
    "app/page.tsx": `"use client";
      import { useEffect, useState } from "react";
      import Link from "next/link";
      import { useDb, useExec, useQuery, useFirst, useTransaction } from "web-sqlite-js/react";
      export default function Notes() {
        const [body, setBody] = useState("");
        ${editor}
        useEffect(() => () => { window.dispatchEvent(new Event("editor-disposed")) }, []);
        if (db.error || list.error) return <button onClick={retry}>Retry read</button>;
        if (db.loading || !list.rows) return <p>Opening notes</p>;
        return <main>
          <input value={body} onChange={e => setBody(e.target.value)} />
          <button onClick={() => save(body)}>Save</button>
          <button onClick={() => edit(body)}>Edit</button>
          <output>{batch.error ? "Rolled back" : selected.row?.body}</output>
          {list.rows.map(note => <p key={note.body}>{note.body}</p>)}
          <Link href="/away">Leave</Link>
        </main>;
      }`,
    "app/away/page.tsx": `import Link from "next/link";
      export default function Away() { return <Link href="/">Return</Link> }`,
  },
  build: [["node_modules/.bin/next", "build", "--webpack"]],
  start: ["node_modules/.bin/next", "start", "-H", "127.0.0.1"],
};
const nuxt = {
  dependencies: { nuxt: "4.4.8", vue: "3.5.39", "vue-tsc": "3.3.12" },
  overrides: { vue: "3.5.39", "@vue/compiler-ssr": "3.5.39" },
  files: {
    "nuxt.config.ts": `export default defineNuxtConfig({
      compatibilityDate: "2025-01-01",
      devtools: { enabled: false },
      routeRules: { "/**": { headers: ${JSON.stringify(headers)} } }
    })`,
    "app/plugins/sql.ts": `import { createSql } from "web-sqlite-js/vue";
      export default defineNuxtPlugin(({ vueApp }) => {
        vueApp.use(createSql("notes", { releases: ${releases} }));
      })`,
    "app/pages/index.vue": `<script setup lang="ts">
      import { useDb, useExec, useQuery, useFirst, useTransaction } from "web-sqlite-js/vue";
      const body = ref("");
      ${editor}
      onUnmounted(() => window.dispatchEvent(new Event("editor-disposed")));
      </script>
      <template>
        <main>
          <button v-if="db.error || list.error" @click="retry">Retry read</button>
          <p v-else-if="db.loading || !list.rows">Opening notes</p>
          <template v-else>
            <input v-model="body" />
            <button @click="save(body)">Save</button>
            <button @click="edit(body)">Edit</button>
            <output>{{batch.error ? "Rolled back" : selected.row?.body}}</output>
            <p v-for="note in list.rows" :key="note.body">{{note.body}}</p>
            <NuxtLink to="/away">Leave</NuxtLink>
          </template>
        </main>
      </template>`,
    "app/pages/away.vue":
      '<template><NuxtLink to="/">Return</NuxtLink></template>',
  },
  build: [
    ["node_modules/.bin/nuxt", "build"],
    ["node_modules/.bin/vue-tsc", "--noEmit", "-p", ".nuxt/tsconfig.app.json"],
  ],
  start: [".output/server/index.mjs"],
};

async function check(browser, name, app) {
  const cwd = mkdtempSync(join(tmpdir(), "web-sqlite-" + name + "-"));
  const context = await browser.newContext();
  await context.tracing.start({ screenshots: true, snapshots: true });
  let server;
  try {
    const manifest = {
      name: "test-" + name,
      type: "module",
      private: true,
      dependencies: {
        ...app.dependencies,
        typescript: "5.9.3",
        "web-sqlite-js": "file:" + archive,
      },
      overrides: app.overrides,
    };
    writeFileSync(join(cwd, "package.json"), JSON.stringify(manifest));
    for (const [file, source] of Object.entries(app.files)) {
      mkdirSync(join(cwd, dirname(file)), { recursive: true });
      writeFileSync(join(cwd, file), source);
    }
    const options = { cwd, env, stdio: "inherit" };
    execFileSync(
      "npm",
      [
        "install",
        "--ignore-scripts",
        "--prefer-offline",
        "--no-audit",
        "--no-fund",
      ],
      options,
    );
    for (const build of app.build)
      execFileSync(process.execPath, build, options);
    const listener = createServer().listen(0, "127.0.0.1");
    await once(listener, "listening");
    const port = String(listener.address().port);
    listener.close();
    await once(listener, "close");
    server = spawn(process.execPath, app.start, {
      ...options,
      env: { ...env, PORT: port, HOST: "127.0.0.1" },
    });

    const url = "http://127.0.0.1:" + port;
    let ssr;
    for (let attempt = 0; attempt < 100 && !ssr; ++attempt) {
      assert.equal(server.exitCode, null, name + " stopped before rendering");
      await delay(100);
      ssr = await fetch(url).catch(() => undefined);
    }
    assert.equal(ssr?.status, 200);
    assert.match(await ssr.text(), /<p>Opening notes<\/p>/);

    const page = await context.newPage();
    const failures = [];
    page.on("pageerror", (error) => failures.push(error.message));
    page.on("console", (message) => {
      if (
        /^\[web-sqlite-js\] worker error: .*(no such table: visible_notes|UNIQUE constraint failed: audit.note)/.test(
          message.text(),
        )
      )
        return;
      if (
        message.type() === "error" ||
        /hydration.*mismatch/i.test(message.text())
      )
        failures.push(message.text());
    });
    const note = "O'Neil " + randomUUID();
    const edited = note + " edited";
    await page.goto(url);
    assert(await page.evaluate(() => crossOriginIsolated));
    await page.locator("input").fill(note);
    await page.evaluate(() =>
      window.sqlite.notes.exec("DROP VIEW visible_notes"),
    );
    await page.getByText("Save", { exact: true }).click();
    const retry = page.getByText("Retry read", { exact: true });
    await retry.waitFor();
    await page.evaluate((sql) => window.sqlite.notes.exec(sql), view);
    await retry.click();
    const expectNote = async (body) => {
      await page
        .getByText(body, { exact: true })
        .and(page.locator("p"))
        .waitFor();
      await page.waitForFunction(
        (text) => document.querySelector("output")?.textContent === text,
        body,
      );
      assert.equal(await page.locator("p").count(), 1);
    };
    await expectNote(note);
    const edit = page.getByText("Edit", { exact: true });
    await page.locator("input").fill(edited);
    await edit.click();
    await expectNote(edited);
    await page.locator("input").fill("discard");
    await edit.click();
    await page.getByText("Rolled back", { exact: true }).waitFor();
    assert.deepEqual(
      await page.evaluate(() =>
        window.sqlite.notes.query(
          "SELECT body, note FROM notes JOIN audit ON id=note",
        ),
      ),
      [{ body: edited, note: 1 }],
    );
    await page.evaluate(() => {
      window.initialDb = window.sqlite.notes;
      window.addEventListener("editor-disposed", () => {
        window.disposed = true;
      });
    });
    await page.getByText("Leave", { exact: true }).click();
    await page.getByText("Return", { exact: true }).waitFor();
    await page.waitForFunction(() => window.disposed);
    await page.getByText("Return", { exact: true }).click();
    await expectNote(edited);
    assert(
      await page.evaluate(
        () => !!window.initialDb && window.sqlite.notes === window.initialDb,
      ),
    );
    await page.reload();
    await expectNote(edited);
    assert.deepEqual(failures, []);
    console.log(
      name,
      app.dependencies[name],
      browser.version(),
      note,
      "SSR, hydration, four operations, read retry, rollback, route disposal, return and reload passed",
    );
  } finally {
    server?.kill();
    await context.tracing.stop({ path: resolve("tmp/release", name + ".zip") });
    await context.close();
    rmSync(cwd, { recursive: true, force: true });
  }
}

const browser = await chromium.launch({
  executablePath: process.env.DIANZHI_SYSTEM_CHROMIUM,
});
try {
  for (const [name, app] of Object.entries({ next, nuxt })) {
    await check(browser, name, app);
  }
} finally {
  await browser.close();
}
