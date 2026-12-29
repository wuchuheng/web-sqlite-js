import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import type { Browser, Locator, Page } from "playwright";
import type {} from "web-sqlite-js";
import site from "../package.json" with { type: "json" };

const cdn = `https://cdn.jsdelivr.net/npm/web-sqlite-js@${site.dependencies["web-sqlite-js"]}/dist/index.js`;

async function checkFile(
  page: Page,
  trigger: Locator,
  query: string,
  expected: unknown[][],
) {
  const pending = page.waitForEvent("download");
  await trigger.click();
  const path = await (await pending).path();
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    assert.equal(
      db.prepare("PRAGMA integrity_check").get()?.integrity_check,
      "ok",
    );
    assert.deepEqual(db.prepare(query).all().map(Object.values), expected);
  } finally {
    db.close();
  }
}

async function assertInspectable(page: Page, name?: string) {
  const databases = await page.evaluate(() => Object.keys(window.sqlite ?? {}));
  assert.equal(
    databases.length,
    1,
    page.url() + " must expose its live connection",
  );
  if (name) assert.equal(databases[0], name);
}

async function ready(page: Page) {
  await page.locator("form button:enabled").first().waitFor();
  assert.equal(await page.locator("output").innerText(), "");
  await assertInspectable(page);
}

async function checkNotes(page: Page) {
  const marker = "Tide " + randomUUID();
  await page.waitForURL(/\/labs\/notes(?:\.html)?$/);
  await ready(page);
  const save = page.getByRole("button", { name: "Save" });
  const input = page.getByLabel("Note", { exact: true });
  await input.fill("   ");
  await save.click();
  await page.getByText("Type a note before saving.").waitFor();

  for (const text of [marker, "Open note"]) {
    await input.fill(text);
    await save.click();
    await ready(page);
  }
  const completed = page.getByRole("checkbox", { name: marker });
  await completed.click();
  await ready(page);
  await page.reload();
  await ready(page);
  assert.ok(await completed.isChecked());
  assert.equal(await page.locator("li").count(), 2);

  const filter = page.getByLabel("Show notes");
  for (const [value, expected] of [
    ["0", "Open note"],
    ["1", marker],
  ]) {
    await filter.selectOption(value);
    await ready(page);
    assert.deepEqual(
      (await page.locator("li").allInnerTexts()).map((line) => line.trim()),
      [expected],
    );
  }
  await checkFile(
    page,
    page.getByText("Download"),
    "SELECT body, done FROM notes ORDER BY id",
    [
      [marker, 1],
      ["Open note", 0],
    ],
  );
  console.log(
    "Reload and independent integrity check passed",
    page.url(),
    marker,
  );
}

async function checkSteps(page: Page) {
  await page.goto("/tutorials/steps");
  const lesson = page.locator(".lesson");
  const app = lesson.frameLocator("iframe");
  const marker = "Steps " + randomUUID();
  for (let step = 1; step <= 3; step++) {
    if (step > 1) await lesson.locator("#step-" + step).click();
    const file = "/steps/" + step + ".html";
    await lesson.locator(`iframe[src="${file}"]`).waitFor();
    await lesson.getByRole("button", { name: "index.html" }).click();
    assert.equal(
      (await lesson.locator("pre:visible code").innerText()).trim(),
      readFileSync(new URL("../public" + file, import.meta.url), "utf8").trim(),
    );
    if (step === 1) await app.getByText("No notes yet.").waitFor();
    if (step === 2) {
      await app.getByLabel("Note", { exact: true }).fill(marker);
      await app.getByRole("button", { name: "Save" }).click();
      await app.getByText(marker).waitFor();
      await app.locator("button:enabled").waitFor();
    }
  }
  await app.getByRole("checkbox").click();
  await app.locator("input:checked:enabled").waitFor();
  await lesson.locator("#step-2").click();
  await lesson.locator('iframe[src="/steps/2.html"]').waitFor();
  await app.getByText(marker).waitFor();
  assert.equal(await app.getByRole("checkbox").count(), 0);
  await lesson.locator("#step-3").click();
  await app.locator("input:checked:enabled").waitFor();
  await page.reload();
  await app.locator("input:checked:enabled").waitFor();
  assert.deepEqual(
    (await app.locator("li").allInnerTexts()).map((t) => t.trim()),
    [marker],
  );
}

async function checkTasks(page: Page) {
  await page.goto("/labs/todos.html");
  await ready(page);
  await assertInspectable(page, "tutorial-tasks");
  const input = page.getByLabel("Tasks");
  await input.fill("Pack, Find map");
  await page.getByText("Add batch").click();
  await ready(page);
  await input.fill("Buy tickets, Pack");
  await page.getByText("Add batch").click();
  await page
    .locator("output")
    .filter({ hasText: /UNIQUE/i })
    .waitFor();
  await page.getByRole("button", { name: "Read tasks" }).click();
  await ready(page);
  assert.deepEqual(await page.locator("li").allInnerTexts(), [
    "Finish Pack",
    "Finish Find map",
  ]);
  await page.getByText("Finish").first().click();
  await ready(page);
  await page.reload();
  await ready(page);
  assert.deepEqual(await page.locator("li").allInnerTexts(), [
    "Finish Find map",
  ]);
}

async function checkBackup(page: Page) {
  await page.goto("/labs/backup.html");
  await ready(page);
  const revisions = ["Draft " + randomUUID(), "Published"];
  const input = page.getByLabel("Revision");
  for (const text of revisions) {
    await input.fill(text);
    await page.getByText("Save").click();
    await ready(page);
    await page.getByText("Take snapshot").click();
    await ready(page);
  }
  // Both downloads happen after the second commit. The first must still lack that row.
  for (const index of [0, 1]) {
    await checkFile(
      page,
      page.getByRole("link").nth(index),
      "SELECT body FROM revisions ORDER BY id",
      revisions.slice(0, index + 1).map((text) => [text]),
    );
  }
  await input.fill(revisions[1]);
  await page.getByText("Save").click();
  await page
    .locator("output")
    .filter({ hasText: /UNIQUE/i })
    .waitFor();
  await page.reload();
  await ready(page);
  assert.equal(
    await page.locator("p").innerText(),
    "In SQLite · " + revisions.join(", "),
  );
  assert.equal(await page.getByRole("link").count(), 0);
}

// The compiled framework fixtures use the same accessible controls as the CDN pages.
export async function checkChapter(page: Page, relational: boolean) {
  const marker = "High tide " + randomUUID();
  const note = page.getByLabel("Note", { exact: true });
  const book = page.getByLabel("Notebook");
  const save = page.getByRole("button", { name: "Save", exact: true });
  const read = page.getByRole("button", { name: "Read notes", exact: true });
  const rows = page.locator("main ol li");

  await ready(page);
  await assertInspectable(page, relational ? "article-books" : "article-notes");
  assert.equal(await rows.count(), 0);
  if (relational) await book.fill("Coast");
  await note.fill(marker);
  await read.click();
  await ready(page);
  assert.equal(await note.inputValue(), marker);
  assert.equal(await rows.count(), 0);
  await save.click();
  await rows.filter({ hasText: marker }).waitFor();
  await ready(page);
  const expected = [relational ? "Coast · " + marker : marker];
  assert.deepEqual(await rows.allInnerTexts(), expected);
  if (relational) {
    await note.fill("Sea mist");
    await save.click();
    await rows.filter({ hasText: "Sea mist" }).waitFor();
    await ready(page);
    expected.push("Coast · Sea mist");
    assert.deepEqual(await rows.allInnerTexts(), expected);

    await book.fill("Ghost");
    await note.fill("");
    await save.click();
    await page
      .locator("output")
      .filter({ hasText: /CHECK constraint/i })
      .waitFor();
    await assertInspectable(page);
    await read.click();
    await page
      .locator("output")
      .filter({ hasText: /CHECK constraint/i })
      .waitFor({ state: "hidden" });
    await ready(page);
    // The LEFT JOIN would expose an orphan notebook as "Ghost · (empty)".
    assert.deepEqual(await rows.allInnerTexts(), expected);
    assert.deepEqual(
      await page.evaluate(() =>
        window.sqlite!["article-books"]!.query("SELECT name FROM notebooks"),
      ),
      [{ name: "Coast" }],
    );
  }

  await page.reload();
  await rows.filter({ hasText: marker }).waitFor();
  await read.click();
  await ready(page);
  assert.deepEqual(await rows.allInnerTexts(), expected);
}

export async function checkArticles(browser: Browser, baseURL: string) {
  const page = await browser.newPage({ baseURL, serviceWorkers: "block" });
  const traces = process.env.ARTICLE_TRACES;
  const realCdn = process.env.CHECK_REAL_CDN === "1";
  if (traces) {
    mkdirSync(traces, { recursive: true });
    await page.context().tracing.start({ screenshots: true, snapshots: true });
  }
  try {
    if (!realCdn) {
      await page.context().route(cdn, (route) =>
        route.fulfill({
          path: fileURLToPath(import.meta.resolve("web-sqlite-js")),
          contentType: "text/javascript",
          headers: { "access-control-allow-origin": "*" },
        }),
      );
    }
    await page.goto("/");
    await page.getByRole("link", { name: "Build a notes app" }).click();
    const open = page.getByRole("link", { name: "Open Field notes" });
    const pending = page.context().waitForEvent("page");
    await open.click();
    const demo = await pending;
    try {
      await checkNotes(demo);
    } finally {
      await demo.close();
    }
    await checkSteps(page);
    await checkTasks(page);
    await checkBackup(page);
    await page.goto("/labs/cdn-notes.html");
    await checkChapter(page, false);
    await page.goto("/labs/cdn-books.html");
    await checkChapter(page, true);
  } finally {
    if (traces) {
      const file = realCdn ? "articles-cdn.zip" : "articles-local.zip";
      await page.context().tracing.stop({ path: join(traces, file) });
    }
    await page.close();
  }
}
