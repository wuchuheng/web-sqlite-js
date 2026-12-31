import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { checkFrameworks } from "./check-frameworks";
import { checkFirstQuery } from "./check-first-query";
import { chromium } from "playwright";
import { isolationHeaders } from "../vitepress-docs/.vitepress/preview";

export async function checkTarball(
  tarball: string,
  version: string,
  commit: string,
): Promise<void> {
  const cwd = mkdtempSync(join(tmpdir(), "web-sqlite-consumer-"));
  try {
    writeFileSync(
      join(cwd, "package.json"),
      '{"private":true,"type":"module"}',
    );
    const install = [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      resolve(tarball),
    ];
    const npm = process.env.npm_execpath;
    execFileSync(
      npm ? process.execPath : "npm",
      npm ? [npm, ...install] : install,
      { cwd, stdio: "inherit" },
    );
    const root = join(cwd, "node_modules/web-sqlite-js");
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    assert.equal(pkg.name, "web-sqlite-js");
    assert.equal(pkg.version, version);
    assert.equal(pkg.gitHead, commit);
    for (const peer of Object.keys(pkg.peerDependencies)) {
      assert(pkg.peerDependenciesMeta[peer].optional);
      assert(
        !existsSync(join(cwd, "node_modules", peer)),
        "Native install pulled in " + peer,
      );
    }
    for (const entry of Object.values<{ types: string; default: string }>(
      pkg.exports,
    )) {
      assert(
        existsSync(join(root, entry.types)) &&
          existsSync(join(root, entry.default)),
      );
    }
    for (const file of ["README.md", "LICENSE"]) {
      assert.deepEqual(readFileSync(join(root, file)), readFileSync(file));
    }

    writeFileSync(
      join(cwd, "consumer.ts"),
      `
      import openDB from "web-sqlite-js";
      const db = await openDB("check");
      const file: File = await db.export();
      const saved: void = await db.download({ signal: new AbortController().signal });
      await db.close();
    `,
    );
    const tsc = fileURLToPath(import.meta.resolve("typescript/bin/tsc"));
    execFileSync(
      process.execPath,
      [
        tsc,
        "--strict",
        "--noEmit",
        "--module",
        "NodeNext",
        "--target",
        "ES2022",
        "consumer.ts",
      ],
      { cwd, stdio: "inherit" },
    );
    await checkFirstQuery(cwd);
    await checkDownload(join(root, pkg.exports["."].default), version);
    await checkFrameworks(tarball);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

async function checkDownload(bundle: string, version: string) {
  const browser = await chromium.launch({
    executablePath: process.env.DIANZHI_SYSTEM_CHROMIUM,
  });
  try {
    const page = await browser.newPage({ baseURL: "http://127.0.0.1/" });
    page.setDefaultTimeout(15000);
    await page.route("/", (route) =>
      route.fulfill({
        headers: isolationHeaders,
        contentType: "text/html",
        body: "<button>Download</button>",
      }),
    );
    await page.route("/sqlite.js", (route) => route.fulfill({ path: bundle }));
    await page.goto("/");
    const open = (first: boolean) =>
      page.evaluate(async (first) => {
        const path = "/sqlite.js";
        const { default: openDB } = await import(path);
        const db = await openDB("check");
        if (first)
          await db.exec(
            "CREATE TABLE items(id INTEGER); INSERT INTO items VALUES(42)",
          );
        document.querySelector("button")!.onclick = () => db.download();
        return (await db.devTool.getInfo()).libraryVersion;
      }, first);
    assert.equal(await open(true), version);
    await page.reload();
    assert.equal(await open(false), version);
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button").click(),
    ]);
    assert.equal(file.suggestedFilename(), "check-0.0.0.sqlite3");
    const copy = new DatabaseSync(await file.path(), { readOnly: true });
    try {
      assert.equal(
        copy.prepare("PRAGMA integrity_check").get()?.integrity_check,
        "ok",
      );
      assert.equal(copy.prepare("SELECT id FROM items").get()?.id, 42);
    } finally {
      copy.close();
    }
  } finally {
    await browser.close();
  }
}
