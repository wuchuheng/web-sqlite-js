import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "playwright";
import { isolationHeaders } from "../vitepress-docs/.vitepress/preview";

export async function checkFirstQuery(cwd: string, cdn = false) {
  const [example, importLine] = [
    ...readFileSync("README.md", "utf8").matchAll(/```js\n([\s\S]*?)\n```/g),
  ].map((match) => match[1]);
  const source = cdn ? example.replace(/^import .*/m, importLine) : example;
  const url = importLine.match(/https:[^"]+/)?.[0];
  const browser = await chromium.launch({
    executablePath: process.env.DIANZHI_SYSTEM_CHROMIUM,
  });
  try {
    const page = await browser.newPage({ baseURL: "http://127.0.0.1/" });
    let received = false;
    page.on("response", (response) => {
      if (response.url() === url && response.status() === 200) received = true;
    });
    page.on("pageerror", console.error);
    page.on("requestfailed", (request) =>
      console.error(request.url(), request.failure()),
    );
    page.on("console", (msg) => {
      if (msg.type() === "error") console.error(msg.text());
    });
    let script = "";
    await page.route("/", (route) =>
      route.fulfill({
        headers: isolationHeaders,
        contentType: "text/html",
        body: '<script>console.log = rows => window.rows = rows</script><script type="module" src="/example.js"></script>',
      }),
    );
    await page.route("/example.js", (route) =>
      route.fulfill({ contentType: "text/javascript", body: script }),
    );
    for (const reload of [false, true]) {
      const code = reload
        ? source.replace(/await db\.exec\([\s\S]*?\);/g, "")
        : source;
      if (reload) assert.doesNotMatch(code, /db\.exec|INSERT/);
      script = (
        await build({
          stdin: { contents: code, resolveDir: cwd },
          write: false,
          format: "esm",
          bundle: !cdn,
        })
      ).outputFiles[0].text;
      if (reload) await page.reload();
      else await page.goto("/");
      await page.waitForFunction(
        () =>
          "rows" in window &&
          window.sqlite &&
          Object.keys(window.sqlite).length === 0,
        null,
        { timeout: 15000 },
      );
      const rows = await page.evaluate(() => Reflect.get(window, "rows"));
      assert.deepEqual(rows, [{ body: "High tide" }]);
      console.log(
        cdn ? url : "Installed README",
        reload ? "read after reload" : "first write",
        rows,
        "closed",
        browser.version(),
      );
    }
    if (cdn) assert(received, "Expected a live CDN response");
  } finally {
    await browser.close();
  }
}
