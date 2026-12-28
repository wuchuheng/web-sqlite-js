// Run separately from docs:check. This command installs seven real framework
// toolchains in temporary directories and never resolves an adapter from src/.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright";
import { preview } from "vite";
import { isolationHeaders } from "../.vitepress/preview";
import { checkChapter } from "./check-articles";
import site from "../package.json" with { type: "json" };

const docs = fileURLToPath(new URL("../", import.meta.url));
const source = (name: string) => readFileSync(join(docs, "blog", name), "utf8");
const headers = JSON.stringify(isolationHeaders);
const core = {
  "web-sqlite-js": site.dependencies["web-sqlite-js"],
  typescript: "5.9.3",
};
const react = {
  react: "19.2.5",
  "react-dom": "19.2.5",
  "@types/react": "19.3.4",
  "@types/react-dom": "19.3.0",
  "@types/node": "22.20.8",
};
const options = {
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: "1",
    NUXT_TELEMETRY_DISABLED: "1",
  },
} as const;
const stores = ["notes", "books"] as const;

function write(file: string, text: string) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

function install(cwd: string, packages: Record<string, string>) {
  write(
    join(cwd, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      name: "article-example",
      dependencies: { ...core, ...packages },
      ...(packages.nuxt && {
        overrides: { vue: packages.vue, "@vue/compiler-ssr": packages.vue },
      }),
    }),
  );
  execFileSync(
    "npm",
    [
      "install",
      "--ignore-scripts",
      "--no-fund",
      "--no-audit",
      "--prefer-offline",
    ],
    { cwd, ...options },
  );
}

// Apply the single edit from the second article to the exact first component.
function component(chapter: string, filename: string, store: string) {
  const article = source(chapter + "-sqlite.md");
  const panel = source("examples/" + filename);
  assert.ok(article.includes("examples/" + filename));
  assert.ok(article.includes("examples/notes.ts"));
  if (store === "notes") return panel;
  const followUp = source(chapter + "-relational.md");
  assert.ok(followUp.includes("examples/books.ts"));
  const field = followUp.match(/<input name="book" [^>]+>/)?.[0];
  assert.ok(field);
  return panel.replace('<input name="body"', field + '\n<input name="body"');
}

async function verify(
  browser: Browser,
  url: string,
  chapter: string,
  store: string,
  ssr = false,
) {
  const page = await browser.newPage({ serviceWorkers: "block" });
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (message) => {
    if (/hydrat/i.test(message.text())) errors.push(message.text());
  });
  const traces = process.env.ARTICLE_TRACES;
  if (traces) {
    mkdirSync(traces, { recursive: true });
    await page.context().tracing.start({ screenshots: true, snapshots: true });
  }
  try {
    const response = await page.goto(url, { waitUntil: "networkidle" });
    assert.ok(response && response.ok(), url);
    if (ssr) assert.match(await response.text(), /Field notes/);
    assert.ok(await page.evaluate(() => crossOriginIsolated));
    await checkChapter(page, store === "books");
    const result = page.locator("main ol li");
    const rows = await result.allInnerTexts();
    if (ssr) {
      // This marker vanishes on a document reload, unlike OPFS data.
      await page.evaluate(
        () => (document.documentElement.dataset.navigation = "started"),
      );
      await page.getByRole("link", { name: "Home" }).click();
      await page.getByRole("heading", { name: "Home" }).waitFor();
      await page.getByRole("link", { name: store }).click();
      await page.getByRole("heading", { name: "Field notes" }).waitFor();
      assert.equal(
        await page.locator("html").getAttribute("data-navigation"),
        "started",
      );
      await page.getByRole("button", { name: "Read notes" }).click();
      await result.first().waitFor();
      assert.deepEqual(await result.allInnerTexts(), rows);
    }
    assert.deepEqual(errors, []);
    console.log("PASS", chapter, store, url, rows);
  } finally {
    if (traces)
      await page
        .context()
        .tracing.stop({ path: join(traces, chapter + "-" + store + ".zip") });
    await page.close();
  }
}

const clients = [
  [
    "react",
    "React.tsx",
    "tsc",
    'import plugin from "@vitejs/plugin-react"',
    'import {createRoot} from "react-dom/client"; import App from "./App"; createRoot(document.querySelector("app-root")!).render(<App/>);',
  ],
  [
    "vue",
    "Vue.vue",
    "vue-tsc",
    'import plugin from "@vitejs/plugin-vue"',
    'import {createApp} from "vue"; import App from "./App.vue"; createApp(App).mount("app-root");',
  ],
  [
    "solid",
    "Solid.tsx",
    "tsc",
    'import plugin from "vite-plugin-solid"',
    'import {render} from "solid-js/web"; import App from "./App"; render(()=> <App/>,document.querySelector("app-root")!);',
  ],
  [
    "svelte",
    "Svelte.svelte",
    "svelte-check",
    'import {svelte as plugin} from "@sveltejs/vite-plugin-svelte"',
    'import {mount} from "svelte"; import App from "./App.svelte"; mount(App,{target:document.querySelector("app-root")!});',
  ],
  // ngc compiles the component. The extra import handles partially compiled
  // Angular libraries in this Vite harness outside the Angular CLI linker.
  [
    "angular",
    "Angular.ts",
    "ngc",
    "const plugin=()=>false",
    'import "@angular/compiler"; import {bootstrapApplication} from "@angular/platform-browser"; import {App} from "./App"; bootstrapApplication(App);',
  ],
] as const;

async function clientsOnly(browser: Browser, root: string) {
  const angular = "21.2.28";
  install(root, {
    ...react,
    vite: "7.3.2",
    "@vitejs/plugin-react": "5.2.0",
    vue: "3.5.26",
    "@vitejs/plugin-vue": "6.0.7",
    "vue-tsc": "3.3.12",
    "solid-js": "1.9.12",
    "vite-plugin-solid": "2.11.17",
    svelte: "5.63.0",
    "svelte-check": "4.8.2",
    "@sveltejs/vite-plugin-svelte": "6.2.4",
    "@angular/compiler": angular,
    "@angular/compiler-cli": angular,
    "@angular/core": angular,
    "@angular/platform-browser": angular,
    "@angular/common": angular,
    rxjs: "7.8.2",
  });
  for (const [chapter, filename, compiler, plugin, main] of clients) {
    for (const store of stores) {
      const cwd = join(root, chapter + "-" + store);
      const put = (name: string, text: string) => write(join(cwd, name), text);
      const entry = filename.endsWith("tsx") ? "main.tsx" : "main.ts";
      const isAngular = chapter === "angular";
      put("App." + filename.split(".")[1], component(chapter, filename, store));
      put("store.ts", source("examples/" + store + ".ts"));
      put(entry, main);
      put(
        "index.html",
        `<!doctype html><meta charset="utf-8"><app-root></app-root>
        <script type="module" src="./${isAngular ? "ng/main.js" : entry}"></script>`,
      );
      put("vite.config.mjs", plugin + ";export default {plugins:[plugin()]}");
      put(
        "tsconfig.json",
        JSON.stringify({
          include: ["*.ts", "*.tsx", "*.svelte", "*.vue"],
          compilerOptions: {
            target: "ES2022",
            module: "ESNext",
            moduleResolution: "bundler",
            skipLibCheck: true,
            strict: true,
            types: ["vite/client"],
            noEmit: !isAngular,
            jsx: "react-jsx",
            ...(chapter === "solid" && {
              jsx: "preserve",
              jsxImportSource: "solid-js",
            }),
            ...(chapter === "svelte" && {
              verbatimModuleSyntax: true,
              isolatedModules: true,
            }),
            ...(isAngular && { outDir: "ng", experimentalDecorators: true }),
          },
          angularCompilerOptions: { strictTemplates: true },
        }),
      );
      const bin = (name: string) => join(root, "node_modules/.bin", name);
      execFileSync(
        bin(compiler),
        [compiler === "svelte-check" ? "--tsconfig" : "-p", "tsconfig.json"],
        { cwd, ...options },
      );
      execFileSync(bin("vite"), ["build"], { cwd, ...options });
      const server = await preview({
        root: cwd,
        configFile: false,
        preview: { host: "127.0.0.1", port: 0, headers: isolationHeaders },
      });
      try {
        const address = server.httpServer.address();
        assert.ok(address && typeof address === "object");
        await verify(
          browser,
          "http://127.0.0.1:" + address.port + "/",
          chapter,
          store,
        );
      } finally {
        await server.close();
      }
    }
  }
}

async function rendered(
  browser: Browser,
  cwd: string,
  chapter: "next" | "nuxt",
) {
  const put = (name: string, text: string) => write(join(cwd, name), text);
  const next = chapter === "next";
  if (next) {
    install(cwd, { ...react, next: "16.1.6" });
    put(
      "next.config.mjs",
      `export default {experimental:{cpus:2},async headers(){
      return [{source:"/:path*",headers:Object.entries(${headers}).map(([key,value])=>({key,value}))}]
    }}`,
    );
    put(
      "app/layout.tsx",
      `import Link from "next/link";
      export default function Layout({children}:{children:React.ReactNode}){
        return <html lang="en"><body>{children}<Link href="/">Home</Link>
          <Link href="/notes">notes</Link><Link href="/books">books</Link></body></html>
      }`,
    );
    put("app/page.tsx", "export default function Home(){return <h1>Home</h1>}");
  } else {
    install(cwd, { nuxt: "4.4.8", vue: "3.5.39" });
    put(
      "nuxt.config.ts",
      `export default defineNuxtConfig({compatibilityDate:"2025-01-01",
      routeRules:{"/**":{headers:${headers}}}})`,
    );
    put(
      "app/app.vue",
      `<template><NuxtPage/><NuxtLink to="/">Home</NuxtLink>
      <NuxtLink to="/notes">notes</NuxtLink><NuxtLink to="/books">books</NuxtLink></template>`,
    );
    put("app/pages/index.vue", "<template><h1>Home</h1></template>");
  }
  for (const store of stores) {
    const folder = (next ? "app/" : "app/features/") + store + "/";
    put(folder + "store.ts", source("examples/" + store + ".ts"));
    if (next) {
      assert.ok(source("next-sqlite.md").includes('"use client";'));
      put(
        folder + "page.tsx",
        '"use client";\n' + component(chapter, "React.tsx", store),
      );
    } else {
      const route = source("nuxt-sqlite.md").match(
        /```vue\n([\s\S]+?)\n```/,
      )?.[1];
      assert.ok(route);
      put(folder + "FieldNotes.vue", component(chapter, "Vue.vue", store));
      put(
        "app/pages/" + store + ".vue",
        route.replace("/notes/", "/" + store + "/"),
      );
    }
  }

  const bin = join(cwd, "node_modules/.bin", chapter);
  execFileSync(bin, next ? ["build", "--webpack"] : ["build"], {
    cwd,
    ...options,
  });
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const address = probe.address();
  assert.ok(address && typeof address === "object");
  const port = String(address.port);
  probe.close();
  await once(probe, "close");
  const server = spawn(
    next ? bin : process.execPath,
    next
      ? ["start", "--hostname", "127.0.0.1", "--port", port]
      : [".output/server/index.mjs"],
    { ...options, cwd, env: { ...options.env, HOST: "127.0.0.1", PORT: port } },
  );
  try {
    const base = "http://127.0.0.1:" + port + "/";
    for (let i = 0; i < 100; i++) {
      if (server.exitCode !== null)
        throw Error(chapter + " exited before serving");
      if (
        await fetch(base).then(
          (r) => r.ok,
          () => false,
        )
      )
        break;
      await sleep(100);
    }
    for (const store of stores)
      await verify(browser, base + store, chapter, store, true);
  } finally {
    if (server.exitCode === null) {
      server.kill();
      await once(server, "exit");
    }
  }
}

const browser = await chromium.launch({
  executablePath: process.env.DIANZHI_SYSTEM_CHROMIUM,
});
const root = mkdtempSync(join(tmpdir(), "sqlite-articles-"));
try {
  await clientsOnly(browser, join(root, "vite"));
  await rendered(browser, join(root, "next"), "next");
  await rendered(browser, join(root, "nuxt"), "nuxt");
} finally {
  await browser.close();
  rmSync(root, { recursive: true, force: true });
}
