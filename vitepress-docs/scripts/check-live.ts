import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Browser, Page } from "playwright";
import { clients } from "./chapter-sources";
import { checkChapter } from "./check-articles";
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
  const add = frame.getByRole("button", { name: "Add", exact: true });
  const rows = frame.locator("ol li");
  const input = frame.getByLabel("Tasks");
  const submit = async (text: string) => {
    await input.fill(text);
    await add.click();
  };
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
  await submit("Pack");
  await rows.getByText("Pack", { exact: true }).waitFor();
  await submit("Map, Camera");
  await frame.getByText("Latest: Camera", { exact: true }).waitFor();
  await submit("Boots, Pack");
  await frame
    .locator("output")
    .filter({ hasText: /Duplicate task/ })
    .waitFor();
  await frame.getByRole("button", { name: "Refresh" }).click();
  await frame
    .locator("output")
    .filter({ hasText: /Duplicate task/ })
    .waitFor({ state: "hidden" });
  const expected = ["Pack", "Map", "Camera"];
  assert.deepEqual(await rows.allTextContents(), expected);
  const saved = await iframe.evaluate(async (element, id) => {
    const win = (element as HTMLIFrameElement).contentWindow!;
    return win.sqlite!["todos-" + id]!.query<{ title: string }>(
      "SELECT title FROM todos ORDER BY id",
    );
  }, id);
  assert.deepEqual(
    saved.map((row) => row.title),
    expected,
  );
  await page.reload();
  await frame.getByText("Latest: Camera", { exact: true }).waitFor();
  assert.deepEqual(await rows.allTextContents(), expected);
  console.log(
    "PASS",
    id,
    runtime[1],
    "source, query, latest, add, transaction, rollback, reload",
  );
}

async function checkHookTutorial(page: Page) {
  await page.goto("/tutorials/hooks");
  const lesson = page.locator(".lesson");
  const frame = lesson.frameLocator("iframe");
  const input = frame.getByLabel("Tasks");
  const refresh = frame.getByRole("button", { name: "Refresh" });
  const rows = frame.locator("ol li");
  await input.fill("Pack water");
  await refresh.click();
  await frame.locator("input:enabled").waitFor();
  assert.equal(await input.inputValue(), "Pack water");
  assert.equal(await rows.count(), 0);
  for (const [label, file] of [
    ["App.tsx", "React.tsx"],
    ["todos.ts", "todos.ts"],
  ]) {
    await lesson.getByRole("button", { name: label }).click();
    assert.equal(
      (await lesson.locator("pre:visible code").innerText()).trim(),
      readFileSync(
        new URL("../frameworks/examples/" + file, import.meta.url),
        "utf8",
      ).trim(),
    );
  }
  await lesson.locator("#step-2").click();
  await lesson.locator("pre:visible").filter({ hasText: "useExec" }).waitFor();
  await frame.getByRole("button", { name: "Add" }).click();
  await frame.getByText("Latest: Pack water").waitFor();
  await lesson.locator("#step-3").click();
  await lesson
    .locator("pre:visible")
    .filter({ hasText: "batch.transaction" })
    .waitFor();
  await input.fill("Find map, Pack water");
  await frame.getByRole("button", { name: "Add" }).click();
  await frame.getByText(/Duplicate task/).waitFor();
  await refresh.click();
  await frame.getByText(/Duplicate task/).waitFor({ state: "hidden" });
  await frame.locator("input:enabled").waitFor();
  assert.deepEqual(await rows.allTextContents(), ["Pack water"]);
}

export async function checkLive(browser: Browser, baseURL: string) {
  const tutorial = await browser.newPage({ baseURL, serviceWorkers: "block" });
  try {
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
      for (const suffix of ["", "-books"]) {
        await page.goto("/demos/" + id + suffix + ".html");
        await checkChapter(page, suffix !== "");
      }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}
