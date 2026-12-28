import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { build } from "esbuild";
import { chromium } from "playwright";
import { compile } from "svelte/compiler";
import pkg from "../package.json" with { type: "json" };
import { isolationHeaders } from "../vitepress-docs/.vitepress/preview";

const { devDependencies: dev } = pkg;
const consumers = [
  [
    "react",
    {
      react: dev.react,
      "react-dom": dev["react-dom"],
      "@types/react": dev["@types/react"],
      "@types/react-dom": dev["@types/react-dom"],
    },
  ],
  [
    "react",
    {
      react: "18.3.1",
      "react-dom": "18.3.1",
      "@types/react": "18.3.28",
      "@types/react-dom": "18.3.7",
    },
  ],
  ["vue", { vue: dev.vue }],
  [
    "angular",
    {
      "@angular/core": dev["@angular/core"],
      "@angular/platform-browser": dev["@angular/platform-browser"],
      "@angular/common": dev["@angular/common"],
      "@angular/compiler": dev["@angular/compiler"],
      "@angular/compiler-cli": dev["@angular/compiler"],
      typescript: "5.9.3",
      rxjs: dev.rxjs,
    },
  ],
  ["solid", { "solid-js": dev["solid-js"] }],
  ["svelte", { svelte: dev.svelte }],
] as const;

export async function checkFrameworks(tarball: string) {
  const browser = await chromium.launch({
    executablePath: process.env.DIANZHI_SYSTEM_CHROMIUM,
  });
  try {
    for (const [adapter, dependencies] of consumers) {
      const cwd = mkdtempSync(join(tmpdir(), "web-sqlite-" + adapter + "-"));
      const context = await browser.newContext({
        baseURL: "http://127.0.0.1/",
      });
      const version = Object.values(dependencies)[0];
      await context.tracing.start({ screenshots: true, snapshots: true });
      try {
        console.log("Checking", adapter, version);
        writeFileSync(
          join(cwd, "package.json"),
          JSON.stringify({
            private: true,
            type: "module",
            dependencies: {
              ...dependencies,
              [pkg.name]: "file:" + resolve(tarball),
            },
          }),
        );
        const npm = process.env.npm_execpath;
        const install = [
          "install",
          "--ignore-scripts",
          "--prefer-offline",
          "--no-fund",
          "--no-audit",
        ];
        execFileSync(
          npm ? process.execPath : "npm",
          npm ? [npm, ...install] : install,
          { cwd, stdio: "inherit" },
        );
        const files = ["notes.ts", adapter + ".ts"];
        if (adapter === "svelte") files.push("App.svelte", "Child.svelte");
        for (const file of files)
          copyFileSync(join("tests/frameworks", file), join(cwd, file));
        const run = (...args: string[]) =>
          execFileSync(process.execPath, args, { cwd, stdio: "inherit" });
        run(
          "--input-type=module",
          "-e",
          `await import("${pkg.name}/${adapter}")`,
        );
        if (adapter === "angular") {
          writeFileSync(
            join(cwd, "tsconfig.json"),
            JSON.stringify({
              compilerOptions: {
                strict: true,
                target: "ES2022",
                module: "NodeNext",
                experimentalDecorators: true,
              },
              angularCompilerOptions: { strictTemplates: true },
              files: ["angular.ts"],
            }),
          );
          run("node_modules/.bin/ngc", "-p", "tsconfig.json");
        } else
          run(
            fileURLToPath(import.meta.resolve("typescript/bin/tsc")),
            "--strict",
            "--noEmit",
            "--target",
            "ES2022",
            "--module",
            "NodeNext",
            adapter + ".ts",
          );
        await build({
          absWorkingDir: cwd,
          entryPoints: [adapter === "angular" ? "angular.js" : adapter + ".ts"],
          outfile: "app.js",
          bundle: true,
          platform: "browser",
          format: "esm",
          plugins:
            adapter === "svelte"
              ? [
                  {
                    name: "svelte",
                    setup(plugin) {
                      plugin.onLoad({ filter: /\.svelte$/ }, ({ path }) => ({
                        contents: compile(readFileSync(path, "utf8"), {
                          filename: path,
                          generate: "client",
                        }).js.code,
                      }));
                    },
                  },
                ]
              : [],
        });
        const page = await context.newPage();
        const errors: string[] = [];
        page.on("pageerror", (error) => {
          if (page.url().endsWith("?missing")) return;
          errors.push(error.message);
          console.error(error);
        });
        await page.route("**/*", (route) =>
          route.request().resourceType() === "document"
            ? route.fulfill({
                headers: isolationHeaders,
                contentType: "text/html",
                body: '<main></main><script type="module" src="/app.js"></script>',
              })
            : route.fulfill({ path: join(cwd, "app.js") }),
        );
        await page.goto("/?missing");
        await page.waitForFunction(() => !!document.title);
        const required =
          adapter === "vue"
            ? "createSql"
            : adapter === "angular" || adapter === "svelte"
              ? "provideSql"
              : "SqlProvider";
        assert((await page.title()).includes(required), await page.title());
        assert.equal(page.workers().length, 0);
        const marker = randomUUID();
        await page.goto("/?" + marker);
        for (const expected of ["save ok", "reload ok"]) {
          if (expected === "reload ok") await page.reload();
          await page.waitForFunction(() => document.title.length > 0, null, {
            timeout: 20000,
          });
          assert.equal(await page.title(), expected);
        }
        assert.deepEqual(errors, []);
        console.log(
          adapter,
          version,
          browser.version(),
          page.url(),
          "saved and reloaded",
        );
      } finally {
        await context.tracing.stop({
          path: resolve("tmp/release", adapter + "-" + version + ".zip"),
        });
        await context.close();
        rmSync(cwd, { recursive: true, force: true });
      }
    }
  } finally {
    await browser.close();
  }
}
