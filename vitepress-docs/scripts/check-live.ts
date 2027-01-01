import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Browser, Page } from "playwright";
import { clients } from "./chapter-sources";
import { checkChapter } from "./check-articles";
import { checkTasks } from "./check-tasks";
import site from "../package.json" with { type: "json" };

async function checkAdapter(page: Page, id: string, file: string) {
  // Chrome DevTools must see the provider before the reader scrolls or submits.
  await page.goto("/frameworks/" + id);
  const example = page.locator(".live-example");
  const src = "/demos/" + id + "-todos.html";
  const iframe = example.locator("iframe");
  assert.equal(await iframe.getAttribute("src"), src);
  assert.notEqual(await iframe.getAttribute("loading"), "lazy");
  const frame = iframe.contentFrame();
  await frame.locator("form button:enabled").first().waitFor();
  const runtime = await iframe.evaluate(async (element, id) => {
    const win = (element as HTMLIFrameElement).contentWindow!;
    const info = await win.sqlite!["todos-" + id]!.devTool.getInfo();
    return [win.crossOriginIsolated, info.libraryVersion];
  }, id);
  assert.deepEqual(runtime, [true, site.dependencies["web-sqlite-js"]]);
  assert.equal(
    (await example.locator("pre code").first().textContent())?.trim(),
    readFileSync(
      new URL("../frameworks/examples/" + file, import.meta.url),
      "utf8",
    ).trim(),
  );
  await checkTasks(page, frame.locator("main.tasks"));
  const saved = await iframe.evaluate(async (element, id) => {
    const win = (element as HTMLIFrameElement).contentWindow!;
    return win.sqlite!["todos-" + id]!.query<{ done: number }>(
      "SELECT done FROM todos ORDER BY id",
    );
  }, id);
  assert.deepEqual(
    saved.map((row) => row.done),
    [1, 1, 1, 1],
  );
  console.log(
    "PASS",
    id,
    runtime[1],
    "task lifecycle, filters, undo and reload",
  );
}

async function checkHookTutorial(page: Page) {
  await page.goto("/tutorials/hooks");
  const lesson = page.locator(".lesson");
  const frame = lesson.frameLocator("iframe");
  const input = frame.getByLabel("New task", { exact: true });
  await input.fill("Pack water, today");
  for (const [label, file] of [
    ["App.tsx", "React.tsx"],
    ["todos.ts", "todos.ts"],
  ]) {
    await lesson.getByRole("button", { name: label }).click();
    assert.equal(
      (
        await lesson.locator(".live-example pre:visible code").innerText()
      ).trim(),
      readFileSync(
        new URL("../frameworks/examples/" + file, import.meta.url),
        "utf8",
      ).trim(),
    );
  }
  await input.press("Enter");
  await frame.getByText("1 remaining").waitFor();
  await lesson.locator("#step-2").click();
  await lesson
    .locator("pre:visible")
    .filter({ hasText: "rename" })
    .first()
    .waitFor();
  await frame.getByText("Edit", { exact: true }).click();
  await frame.getByLabel("Edit task").fill("Pack water");
  await frame.getByText("Save", { exact: true }).click();
  await frame
    .getByRole("checkbox", { name: "Pack water", exact: true })
    .click();
  await frame.getByText("Completed 1").click();
  await lesson.locator("#step-3").click();
  await lesson
    .locator("pre:visible")
    .filter({ hasText: "transaction" })
    .first()
    .waitFor();
  await frame.getByText("All 1").click();
  await frame.getByText("Batch add").click();
  await frame.getByLabel("Task titles").fill("Map\nCamera");
  await frame.getByText("Add tasks").click();
  await frame.getByText("Camera").waitFor();
  await frame.locator("li").last().getByText("Delete").click();
  await frame.getByText("Undo").click();
  await frame.getByText("Camera").waitFor();
}

async function checkSimpleTodos(page: Page) {
  await page.goto("/demos/react-simple-todos.html");
  const input = page.getByLabel("New task");
  for (const title of ["Buy milk", "Call Sam"]) {
    await input.fill(title);
    await input.press("Enter");
    await page.getByText(title).waitFor();
  }
  await page.reload();
  await page.getByRole("checkbox", { name: "Buy milk" }).click();
  await page.locator("input:checked").waitFor();
  await page
    .locator("li")
    .filter({ hasText: "Call Sam" })
    .getByText("Delete")
    .click();
  await page.getByText("Call Sam").waitFor({ state: "hidden" });
  await page.reload();
  await page.locator("input:checked").waitFor();
  assert.deepEqual(await page.locator("li span").allTextContents(), [
    "Buy milk",
  ]);
}

export async function checkLive(browser: Browser, baseURL: string) {
  const tutorial = await browser.newPage({ baseURL, serviceWorkers: "block" });
  try {
    await checkSimpleTodos(tutorial);
    await checkHookTutorial(tutorial);
  } finally {
    await tutorial.close();
  }
  for (const [id, file] of clients) {
    const page = await browser.newPage({ baseURL, serviceWorkers: "block" });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await checkAdapter(page, id, file);
      await page.goto("/demos/" + id + "-books.html");
      await checkChapter(page, true);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}
