import assert from "node:assert/strict";
import { chromium, type Page } from "playwright";
import { preview } from "vite";

import { checkExamples } from "./check-examples";

async function checkPlayback(page: Page) {
  const demo = page.locator("#playground");
  await demo.getByText("2 rows read", { exact: false }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const frames = await demo.evaluate(async (area) => {
    const table = area.querySelector<HTMLElement>(".table-scroll")!;
    const editor = area.querySelector<HTMLElement>(".sql-window")!;
    const top = editor.offsetTop;
    const height = area.clientHeight;
    const operations = new Set<string>();
    const start = performance.now();
    // A single animation frame with both the old and new cell can move the page.
    while (performance.now() - start < 15000) {
      if (
        table.scrollWidth > table.clientWidth ||
        table.scrollHeight > table.clientHeight
      )
        throw new Error("Transient scrollbar during playback");
      if (area.clientHeight !== height || editor.offsetTop !== top)
        throw new Error("Playback moved the editor or following content");
      const operation = table.querySelector("table")!.className;
      operations.add(operation);
      if (
        operation === "delete" &&
        table.querySelectorAll("tbody tr").length === 2
      )
        break;
      await new Promise(requestAnimationFrame);
    }
    return Array.from(operations);
  });
  assert.deepEqual(frames, ["select", "insert", "update", "delete"]);
  assert.equal(await demo.locator("tbody tr").count(), 2);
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

    await page.goto("/");
    const pause = demo.getByRole("button", { name: "Pause" });
    await pause.click();
    await demo.getByRole("button", { name: "Resume" }).click();
    await demo.getByText("Andy", { exact: true }).waitFor();
    await page.reload();
    await demo.getByText("2 rows read", { exact: false }).waitFor();
    assert.equal(await demo.locator("tbody tr").count(), 2);
    assert.ok(await page.evaluate(() => window.crossOriginIsolated));
    await demo.getByText(/default\.sqlite3/).waitFor();
    await page.getByRole("button", { name: "Try it live" }).click();
    await demo.getByText("Practice database ready").waitFor();
    assert.ok(
      await demo
        .getByRole("button", { name: "Playground" })
        .evaluate((el) => document.activeElement === el),
    );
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

    // The playback loop writes to ID 3. It must never change practice data.
    await demo.getByRole("button", { name: "Auto Demo" }).click();
    const phone = await browser.newPage({
      baseURL: server.resolvedUrls!.local[0],
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      colorScheme: "dark",
    });
    await phone.goto("/");
    await Promise.all([checkPlayback(page), checkPlayback(phone)]);
    await phone.getByRole("button", { name: "Local database file" }).tap();
    await phone.getByRole("button", { name: "Download database" }).waitFor();
    await phone.goto("/transactions.html");
    await phone.getByRole("button", { name: /Enlarge image/ }).tap();
    const dialog = phone.getByRole("dialog", { name: "Image preview" });
    await dialog.getByText("Zoom in").tap();
    await dialog.getByText("Fit to screen").tap();
    await phone.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await phone.close();
    await demo.getByRole("button", { name: "Playground" }).click();
    await demo.getByText("Marker").waitFor();
    const reset = demo.getByRole("button", { name: "Reset" });
    page.once("dialog", (dialog) => dialog.dismiss());
    await reset.click();
    await query("SELECT username FROM users WHERE id=3");
    await demo.getByText("Marker").waitFor();
    page.once("dialog", (dialog) => dialog.accept());
    await reset.click();
    await demo.getByText("Marker").waitFor({ state: "detached" });
    await query("SELECT value FROM keep");
    await demo.getByRole("cell", { name: "42" }).waitFor();

    await page.getByRole("link", { name: "Get Started", exact: true }).click();
    await page.locator("#setup-http-headers").waitFor();
    await page.goBack();
    await demo.getByText("Practice database ready").waitFor();
    await page.goto("/getting-started.html#setup-http-headers");
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null,
    );
    await page.reload();
    await page.locator("#setup-http-headers").waitFor();

    for (const [term, destination] of [
      ["db.query", "api.html#db-query-t-sql-params"],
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
    assert.deepEqual(errors, []);
    console.log(
      "Passed isolation, persistence, stable playback, mobile preview, reset, navigation, search and code examples.",
    );
  } finally {
    await browser.close();
  }
} finally {
  server.httpServer.close();
}
