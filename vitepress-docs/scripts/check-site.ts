import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import type {} from "web-sqlite-js";
import { preview } from "vite";

import site from "../package.json" with { type: "json" };
import { checkExamples } from "./check-examples";
import { checkArticles } from "./check-articles";

async function checkMetadata(page: Page) {
  const origin = "https://web-sqlite-js.wuchuheng.com";
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  const descriptions = new Set<string>();
  for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const { pathname } = new URL(url);
    await page.goto(pathname.endsWith("/") ? pathname : pathname + ".html");
    assert.equal(
      await page.locator('link[rel="canonical"]').getAttribute("href"),
      origin + pathname,
    );
    assert.equal(
      await page.locator('meta[property="og:url"]').getAttribute("content"),
      url,
    );
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    assert.ok(description && !descriptions.has(description), url);
    descriptions.add(description);
    assert.equal(await page.locator("h1").count(), 1, url);
  }
  for (const path of [
    "/",
    "/getting-started",
    "/why",
    "/blog/",
    "/tutorials/",
    "/frameworks/",
    "/api/query",
  ]) {
    assert.ok(sitemap.includes(`<loc>${origin}${path}</loc>`), path);
  }
  await page.goto("/");
  const extension = page.locator(".hero").getByRole("link", {
    name: "DevTools Extension",
    exact: true,
  });
  assert.equal(
    await extension.getAttribute("href"),
    "https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh",
  );
  assert.equal(await extension.getAttribute("target"), "_blank");
  assert.match((await extension.getAttribute("rel")) ?? "", /\bnoopener\b/);
  assert.match(
    await page.locator("main").innerText(),
    /web-sqlite-js.*JavaScript and TypeScript/,
  );
  const info = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  assert.ok(info);
  const site = JSON.parse(info);
  assert.equal(site.name, "Web SQLite");
  assert.equal(site.mainEntity.name, "web-sqlite-js");
  assert.equal(
    site.mainEntity.license,
    site.mainEntity.codeRepository + "/blob/main/LICENSE",
  );
  for (const [url, source] of [
    ["/LICENSE.txt", "../LICENSE"],
    ["/web-sqlite-js.LICENSE.txt", "../node_modules/web-sqlite-js/LICENSE"],
  ]) {
    assert.deepEqual(
      await (await page.request.get(url)).body(),
      await readFile(source),
    );
  }
}

async function checkPlayback(page: Page) {
  const demo = page.locator("#playground");
  await demo.locator("table.insert").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const frames = await demo.evaluate(async (area) => {
    const table = area.querySelector<HTMLElement>(".table-scroll")!;
    const editor = area.querySelector<HTMLElement>(".sql-window")!;
    const top = editor.offsetTop;
    const height = area.clientHeight;
    const filename = area.querySelector(".filename")!.textContent;
    const stages = new Set<string>();
    const start = performance.now();
    // A single animation frame with both the old and new cell can move the page.
    while (performance.now() - start < 45000) {
      if (
        table.scrollWidth > table.clientWidth ||
        table.scrollHeight > table.clientHeight
      )
        throw new Error("Transient scrollbar during playback");
      if (area.clientHeight !== height || editor.offsetTop !== top)
        throw new Error("Playback moved the editor or following content");
      if (area.querySelector(".filename")!.textContent !== filename)
        throw new Error("Database file changed during playback");
      if (area.querySelector(".database .reopening")) {
        if (table.querySelector("tbody tr"))
          throw new Error("Rows still visible during reopen");
        stages.add("reopening");
      } else if (area.querySelector(".database .restored")) {
        if (!table.textContent?.includes("Andy"))
          throw new Error("Reopened database lost the inserted row");
        stages.add("restored");
      } else if (area.querySelector(".database .saved")) {
        const operation = table.querySelector("table")!.className;
        if (operation === "update" && !table.textContent?.includes("Alex"))
          throw new Error("Update did not replace Andy with Alex");
        stages.add(operation);
        if (operation === "select") break;
      }
      await new Promise(requestAnimationFrame);
    }
    return Array.from(stages);
  });
  assert.deepEqual(frames, [
    "insert",
    "reopening",
    "restored",
    "update",
    "delete",
    "select",
  ]);
  assert.equal(await demo.locator("tbody tr").count(), 2);
}

async function checkActiveFile(
  page: Page,
  name: string,
  version = "0.0.0",
  mode = "release",
) {
  const filename = `${version}${mode === "dev" ? ".dev" : ""}.sqlite3`;
  const current = await page.evaluate(async (name) => {
    const db = window.sqlite?.[name];
    if (!db) throw new Error(`Missing connection for ${name}`);
    const info = await db.devTool.getInfo();
    const [main] = await db.query<{ file: string }>(
      "SELECT file FROM pragma_database_list WHERE name = 'main'",
    );
    const root = await navigator.storage.getDirectory();
    const directory = await root.getDirectoryHandle(name);
    await directory.getFileHandle("metadata.sqlite3");
    const versions = await directory.getDirectoryHandle("versions");
    await versions.getFileHandle("0.0.0.sqlite3");
    return { info, path: main.file.replace(/^\//, "") };
  }, name);
  assert.equal(current.info.libraryVersion, site.dependencies["web-sqlite-js"]);
  assert.equal(current.info.filename, name);
  assert.equal(current.info.version, version);
  assert.equal(current.info.mode, mode);
  assert.equal(current.path, `${name}/versions/${filename}`);
  await page
    .locator("#playground .filename")
    .filter({ hasText: filename })
    .waitFor();
  return filename;
}

async function checkPracticeDownload(
  page: Page,
  version: string,
  mode = "release",
) {
  const filename = await checkActiveFile(page, "local-demo", version, mode);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download database" }).click(),
  ]);
  assert.equal(download.suggestedFilename(), `local-demo-${version}.sqlite3`);
  const expected = await page.evaluate(async (filename) => {
    const root = await navigator.storage.getDirectory();
    const directory = await root.getDirectoryHandle("local-demo");
    const versions = await directory.getDirectoryHandle("versions");
    const handle = await versions.getFileHandle(filename);
    return Array.from(
      new Uint8Array(await (await handle.getFile()).arrayBuffer()),
    );
  }, filename);
  assert.deepEqual(
    await readFile(await download.path()),
    Buffer.from(expected),
  );
}

async function checkDevelopmentCopy(page: Page) {
  const demo = page.locator("#playground");
  await page.evaluate(() =>
    window.sqlite!["local-demo"]!.devTool.release(
      {
        version: "0.0.1",
        migrationSQL: "ALTER TABLE users ADD COLUMN note TEXT",
        seedSQL: "UPDATE users SET username='Preview' WHERE id=3",
      },
      "0.0.0",
    ),
  );
  await demo.getByRole("cell", { name: "Preview", exact: true }).waitFor();
  await checkPracticeDownload(page, "0.0.1", "dev");

  // Reset only the current development copy. Rollback should restore the marker.
  page.once("dialog", (dialog) => dialog.accept());
  await demo.getByRole("button", { name: "Reset users table" }).click();
  await demo
    .getByRole("cell", { name: "Preview", exact: true })
    .waitFor({ state: "detached" });
  await demo.locator("button.run:enabled").waitFor();
  assert.equal(await demo.locator("tbody tr").count(), 2);
  await page.evaluate(() =>
    window.sqlite!["local-demo"]!.devTool.rollback("0.0.0", "0.0.1"),
  );
  await demo.getByRole("cell", { name: "Marker", exact: true }).waitFor();
  await checkPracticeDownload(page, "0.0.0");
}

async function checkPlaybackRelease(page: Page) {
  await checkActiveFile(page, "local-playback", "1.0.0");
  const history = await page.evaluate(() =>
    window.sqlite!["local-playback"]!.devTool.getReleases(),
  );
  assert.deepEqual(
    history.map((row) => row.version),
    ["0.0.0", "1.0.0"],
  );
  assert.match(history[1].migrationSQL, /CREATE TABLE IF NOT EXISTS users/);
  assert.match(
    history[1].seedSQL ?? "",
    /INSERT INTO main.users[\s\S]*'foo'[\s\S]*'bar'/,
  );
}

async function checkExistingPlayback(browser: Browser, baseURL: string) {
  const library = fileURLToPath(import.meta.resolve("web-sqlite-js"));
  for (const scenario of ["legacy", "dev", "conflict"]) {
    const page = await browser.newPage({ baseURL, serviceWorkers: "block" });
    page.setDefaultTimeout(5000);
    await page.route("/sqlite.js", (route) => route.fulfill({ path: library }));
    // Prepare OPFS before the homepage gets a chance to open the database.
    await page.goto("/storage.html");
    await page.evaluate(async (scenario) => {
      const path = "/sqlite.js";
      const { openDB } = (await import(path)) as typeof import("web-sqlite-js");
      const db = await openDB(
        "local-playback",
        scenario === "conflict"
          ? {
              releases: [
                { version: "1.0.0", migrationSQL: "CREATE TABLE other(id)" },
              ],
            }
          : undefined,
      );
      await db.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, email TEXT);
        INSERT INTO users VALUES (3, 'Keep', 'keep@example.com');`);
      if (scenario === "dev")
        await db.devTool.release({
          version: "0.0.1",
          migrationSQL: "UPDATE users SET id=4, username='Experiment'",
        });
      await db.close();
    }, scenario);
    await page.goto("/#playground");
    const demo = page.locator("#playground");
    if (scenario === "conflict") {
      await demo
        .getByRole("alert")
        .filter({ hasText: /mismatch/i })
        .waitFor();
      assert.equal(
        await page.evaluate(() => window.sqlite?.["local-playback"]),
        undefined,
      );
    } else {
      const dev = scenario === "dev";
      if (dev) {
        await demo.getByRole("button", { name: "Resume" }).waitFor();
        await checkActiveFile(page, "local-playback", "0.0.1", "dev");
      } else {
        await demo.getByRole("alert").filter({ hasText: "ID 3" }).waitFor();
        await checkPlaybackRelease(page);
      }
      assert.deepEqual(
        await page.evaluate(() =>
          window.sqlite!["local-playback"]!.query("SELECT * FROM users"),
        ),
        [
          {
            id: dev ? 4 : 3,
            username: dev ? "Experiment" : "Keep",
            email: "keep@example.com",
          },
        ],
      );
    }
    await page.close();
  }
}

const server = await preview({
  configFile: ".vitepress/preview.ts",
  preview: { host: "127.0.0.1", port: 0 },
});

try {
  const browser = await chromium.launch({
    executablePath: process.env.DIANZHI_SYSTEM_CHROMIUM,
  });
  try {
    const crawler = await browser.newPage({
      baseURL: server.resolvedUrls!.local[0],
      javaScriptEnabled: false,
    });
    crawler.setDefaultTimeout(5000);
    await checkMetadata(crawler);
    await crawler.close();
    await checkExistingPlayback(browser, server.resolvedUrls!.local[0]);
    const page = await browser.newPage({
      baseURL: server.resolvedUrls!.local[0],
      viewport: { width: 1440, height: 900 },
    });
    page.setDefaultTimeout(10000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
    const demo = page.locator("#playground");
    const run = demo.getByRole("button", { name: "Run SQL" });
    const editor = demo.getByRole("textbox", { name: "SQL editor" });
    const query = async (sql: string) => {
      await editor.focus();
      await editor.press("ControlOrMeta+a");
      await editor.pressSequentially(sql);
      await run.click();
      await demo.locator("button.run:enabled").waitFor();
      assert.equal(await demo.getByRole("alert").count(), 0, sql);
    };

    await page.goto("/#playground");
    const pause = demo.getByRole("button", { name: "Pause" });
    const reset = demo.getByRole("button", { name: "Reset users table" });
    const practice = demo.getByRole("button", { name: "Try it live" });
    const replay = demo.getByRole("button", { name: "Replay demo" });
    await pause.click();
    await demo.getByRole("cell", { name: "foo", exact: true }).waitFor();
    await demo.getByRole("cell", { name: "bar", exact: true }).waitFor();
    await checkPlaybackRelease(page);
    await demo.getByRole("button", { name: "Resume" }).click();
    await demo.getByText("Andy", { exact: true }).waitFor();
    await page.reload();
    await demo.getByText("Reopened").waitFor();
    await pause.click();
    await demo.getByText("Andy", { exact: true }).waitFor();
    page.once("dialog", (dialog) => dialog.accept());
    await reset.click();
    await demo.getByText("2 rows read").waitFor();
    await demo
      .getByText("Andy", { exact: true })
      .waitFor({ state: "detached" });
    assert.equal(await demo.locator("tbody tr").count(), 2);
    assert.ok(await page.evaluate(() => window.crossOriginIsolated));
    await checkPlaybackRelease(page);
    // This browser context is disposable. Simulate a previous Playground install.
    await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory();
      const legacy = await root.getDirectoryHandle("local-demo.sqlite3", {
        create: true,
      });
      const handle = await legacy.getFileHandle("default.sqlite3", {
        create: true,
      });
      const writable = await handle.createWritable();
      await writable.write("previous practice data");
      await writable.close();
    });
    await practice.click();
    await replay.waitFor();
    assert.equal(new URL(page.url()).hash, "#practice");
    await page.waitForFunction(() => window.sqlite?.["local-demo"]);
    assert.deepEqual(
      await page.evaluate(() => Object.keys(window.sqlite ?? {})),
      ["local-demo"],
    );
    assert.ok(await editor.evaluate((el) => document.activeElement === el));
    assert.match(await editor.innerText(), /INSERT INTO users[\s\S]*Sam/);
    await query("SELECT value FROM json_each('[1,2,3,4,5,6,7,8,9,10,11,12]')");
    assert.ok(
      await demo
        .locator(".table-scroll")
        .evaluate((el) => el.scrollHeight > el.clientHeight),
    );
    await query("INSERT INTO users VALUES (3, 'Marker', 'test@example.com')");
    await query("CREATE TABLE keep(value); INSERT INTO keep VALUES (42)");
    await page.reload();
    await demo.getByText("Marker").waitFor();
    await checkActiveFile(page, "local-demo");
    await checkDevelopmentCopy(page);

    // The playback loop writes to ID 3. It must never change practice data.
    const phone = await browser.newPage({
      baseURL: server.resolvedUrls!.local[0],
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      colorScheme: "dark",
    });
    phone.on("pageerror", (error) => errors.push(error.stack ?? error.message));
    await Promise.all([replay.click(), phone.goto("/")]);
    assert.equal(new URL(page.url()).hash, "#playground");
    await page.waitForFunction(() => window.sqlite?.["local-playback"]);
    assert.deepEqual(
      await page.evaluate(() => Object.keys(window.sqlite ?? {})),
      ["local-playback"],
    );
    await Promise.all([checkPlayback(page), checkPlayback(phone)]);
    await checkPlaybackRelease(page);
    const [download] = await Promise.all([
      phone.waitForEvent("download"),
      phone.getByRole("button", { name: "Download database" }).tap(),
    ]);
    assert.equal(download.suggestedFilename(), "local-playback-1.0.0.sqlite3");
    assert.equal(await download.failure(), null);
    await phone.emulateMedia({ reducedMotion: "reduce" });
    await phone.getByRole("button", { name: "Replay demo" }).waitFor();
    await phone.getByRole("button", { name: "Run SQL" }).tap();
    await phone.locator("#playground").getByText("Done").waitFor();
    const command = "npm install web-sqlite-js";
    const install = phone.locator(".install");
    const copy = install.getByRole("button", { name: "Copy install command" });
    assert.equal(await install.locator("code").innerText(), command);
    for (const width of [390, 320, 280, 240]) {
      await phone.setViewportSize({ width, height: 780 });
      await phone
        .getByRole("link", { name: "DevTools Extension", exact: true })
        .tap({ trial: true });
      assert.ok(
        await install.evaluate((block, width) => {
          const code = block.querySelector("code")!;
          const button = block.querySelector("button")!.getBoundingClientRect();
          return (
            document.documentElement.scrollWidth <= width &&
            block.getBoundingClientRect().left >= 0 &&
            code.getBoundingClientRect().right <= button.left &&
            button.right <= width &&
            [block, block.querySelector("pre")!, code].every(
              (el) =>
                el.scrollWidth <= el.clientWidth &&
                el.scrollHeight <= el.clientHeight,
            )
          );
        }, width),
        `The full install command and copy button must fit at ${width}px`,
      );
    }
    await phone
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await copy.press("Enter");
    await install.locator("button.copied").waitFor();
    assert.equal(
      await phone.evaluate(() => navigator.clipboard.readText()),
      command,
    );
    await phone.setViewportSize({ width: 390, height: 844 });
    await phone.goto("/transactions.html");
    await phone.getByRole("button", { name: /Enlarge image/ }).tap();
    const dialog = phone.getByRole("dialog", { name: "Image preview" });
    await dialog.getByText("Zoom in").tap();
    await dialog.getByText("Fit to screen").tap();
    await phone.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await phone.close();
    await practice.click();
    await demo.getByText("Marker").waitFor();
    page.once("dialog", (dialog) => dialog.dismiss());
    await reset.click();
    await query("SELECT username FROM users WHERE id=3");
    await demo.getByText("Marker").waitFor();
    page.once("dialog", (dialog) => dialog.accept());
    await reset.click();
    await demo.getByText("Marker").waitFor({ state: "detached" });
    await query("SELECT value FROM keep");
    await demo.getByRole("cell", { name: "42" }).waitFor();
    const legacyData = await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory();
      const legacy = await root.getDirectoryHandle("local-demo.sqlite3");
      const handle = await legacy.getFileHandle("default.sqlite3");
      return (await handle.getFile()).text();
    });
    assert.equal(legacyData, "previous practice data");

    await page.getByRole("link", { name: "Get Started", exact: true }).click();
    await page.locator("#setup-http-headers").waitFor();
    assert.deepEqual(
      await page
        .locator(".vp-doc h2")
        .evaluateAll((headings) => headings.map((h) => h.id)),
      ["quick-start", "setup-http-headers", "usage"],
    );
    assert.equal(await page.locator(".vp-doc details[open]").count(), 0);
    assert.equal(
      await page.locator('link[rel="canonical"]').getAttribute("href"),
      "https://web-sqlite-js.wuchuheng.com/getting-started",
    );
    assert.equal(
      await page.locator('script[type="application/ld+json"]').count(),
      0,
    );
    await page.goBack();
    await replay.waitFor();
    await demo.getByRole("cell", { name: "foo", exact: true }).waitFor();
    await page.goto("/getting-started.html?setup=next#setup-http-headers");
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null,
    );
    await page.reload();
    const guide = page.locator(".vp-doc");
    await guide.locator("#setup-http-headers").waitFor();
    await guide.getByText("next.config.ts", { exact: true }).waitFor();
    const picker = guide.getByRole("combobox", { name: "Your setup" });
    assert.equal(await picker.inputValue(), "next");
    for (const [choice, config, file] of [
      ["react", "vite.config.js", "src/App.jsx"],
      ["vue", "vite.config.js", "src/App.vue"],
      ["nuxt", "nuxt.config.ts", "app/app.vue"],
      ["angular", "angular.json", "src/app/app.ts"],
      ["svelte", "vite.config.js", "src/App.svelte"],
      ["solid", "vite.config.js", "src/App.tsx"],
      ["cdn", "_headers", "index.html"],
      ["vanilla", "vite.config.js", "src/main.js"],
    ]) {
      await picker.selectOption(choice);
      const text = await guide.innerText();
      assert.ok(text.includes(config) && text.includes(file), choice);
      assert.equal(
        text.includes("npm install web-sqlite-js"),
        choice !== "cdn",
      );
      assert.match(text, /Cross-Origin-Opener-Policy.*same-origin/);
      assert.match(text, /Cross-Origin-Embedder-Policy.*require-corp/);
      assert.equal(await guide.locator("#usage ~ div pre:visible").count(), 2);
    }

    for (const [term, destination] of [
      ["db.query", "api/query.html"],
      ["parameter binding", "essentials.html#parameter-binding"],
      ["rollback", "transactions.html#rollback"],
      ["HTTP headers", "getting-started.html#setup-http-headers"],
      ["SharedArrayBuffer", "troubleshooting.html#sharedarraybuffer"],
      ["transaction", "transactions.html"],
      ["Migrations", "releases.html"],
    ]) {
      await page.locator(".DocSearch-Button").first().click();
      const search = page.locator(".VPLocalSearchBox");
      await search.locator("input").first().fill(term);
      await search.locator(`a[href*="${destination}"]`).first().waitFor();
      const hits = await search
        .locator("a")
        .evaluateAll((links) =>
          links.slice(0, 3).map((link) => link.getAttribute("href")),
        );
      assert.ok(
        hits.some((href) => href?.includes(destination)),
        `${term}: ${hits}`,
      );
      await page.keyboard.press("Escape");
    }

    await checkExamples(browser, server.resolvedUrls!.local[0]);
    await checkArticles(browser, server.resolvedUrls!.local[0]);
    assert.deepEqual(errors, []);
    console.log(
      "Passed static metadata, isolation, persistence, version switching, downloads, playback, mobile preview, reset, navigation, search and code examples.",
    );
  } finally {
    await browser.close();
  }
} finally {
  server.httpServer.close();
}
