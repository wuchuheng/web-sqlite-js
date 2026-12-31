import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import type { Browser } from "playwright";
import { checkFile } from "./check-articles";

const library = fileURLToPath(import.meta.resolve("web-sqlite-js"));

export async function checkExamples(browser: Browser, baseURL: string) {
  const page = await browser.newPage({
    baseURL,
    serviceWorkers: "block",
    // Keep the fixed sidebar clear of controls that examples append to the body.
    viewport: { width: 860, height: 720 },
  });
  try {
    await page.route("/sqlite.js", (route) => route.fulfill({ path: library }));

    async function check(section: string, expected: unknown[]) {
      const [path, id] = section.split("#");
      await page.goto(`/${path}.html#${id}`);
      if (section === "transactions#rollback")
        await page.getByText("Run the complete rollback example").click();
      const code = await page
        .locator(
          `#${id} ~ .language-js pre code, #${id} ~ :is(div, details) > .language-js pre code`,
        )
        .filter({ visible: true })
        .first()
        .innerText({ timeout: 5000 });
      assert.ok(code.includes("web-sqlite-js"), `Missing module in ${section}`);

      // Run the published snippet unchanged, including its import and await db.close().
      const actual = await page.evaluate(async (source) => {
        if (!crossOriginIsolated) throw new Error("Missing isolation headers");
        if (!document.querySelector("script[type=importmap]")) {
          const map = document.createElement("script");
          map.type = "importmap";
          map.textContent = JSON.stringify({
            imports: { "web-sqlite-js": "/sqlite.js" },
          });
          document.head.append(map);
        }

        const lines: unknown[] = [];
        const log = console.log;
        console.log = (...args) =>
          lines.push(args.length === 1 ? args[0] : args);
        const url = URL.createObjectURL(
          new Blob([source], { type: "text/javascript" }),
        );
        try {
          await import(url);
          return lines;
        } catch (error) {
          throw new Error(
            `${location.pathname}${location.hash} failed: ${error}`,
          );
        } finally {
          console.log = log;
          URL.revokeObjectURL(url);
        }
      }, code);
      assert.deepEqual(
        actual,
        expected,
        `Unexpected console output in ${section}`,
      );
    }

    const alice = { username: "Alice" };
    const email = "alice@example.com";
    await check("getting-started#usage", [[{ ...alice, id: 1, email }]]);
    // Inspect the files without reopening the database or inserting Alice again.
    await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory();
      const directory = await root.getDirectoryHandle("quick-start");
      await directory.getFileHandle("metadata.sqlite3");
      const versions = await directory.getDirectoryHandle("versions");
      await versions.getFileHandle("0.0.0.sqlite3");
    });
    await check("opening#reopen", [[{ ...alice, id: 1 }], [{ email }]]);
    await check("essentials#execute", [
      ["Before", [{ email }]],
      ["After update", [{ email: "alice@work.example" }]],
      ["After delete", []],
    ]);
    // Rollback must work without tables left behind by the commit example.
    await check("transactions#rollback", [[alice], [{ total: 1 }]]);
    await check("transactions#commit", [
      [{ total: 3 }],
      [alice, { username: "Bob" }, { username: "Carol" }],
    ]);
    // The practice edits and imported rows must stay out of the address book.
    await check("storage#check-persistence", [[{ ...alice, email }]]);
    await check("backup#download", []);
    await checkFile(
      page,
      page.getByRole("button", { name: "Download contacts", exact: true }),
      "SELECT username, email FROM users ORDER BY id",
      [["Alice", email]],
    );
    await check("backup#snapshot", [
      ["quick-start-0.0.0.sqlite3", "SQLite format 3"],
    ]);
    await check("releases#usage", [[{ email, phone: null }]]);
    await check("releases#usage", [[{ email, phone: null }]]);
    await check("changes#watch", [[1, 2]]);
    await check("logging#trace", [1]);
    await check("versions#try-copy", [
      [{ name: "Alice", color: "blue" }],
      [{ name: "Alice", role: "reader" }],
    ]);
    await check("debugging#debug-mode", [[{ body: "Buy milk" }]]);
    await check("api/open-db#example", [[{ id: 1, ...alice }]]);
    await check("api/exec#example", [1]);
    await check("api/query#example", [[alice]]);
    await check("api/transaction#example", ["Alice"]);
    await check("api/close#example", [[{ ready: 1 }], undefined]);
    await check("api/on-log#example", ["debug"]);
    await check("api/on-change#example", ["Changed"]);
    await check("api/execute#example", [["value", "value"], [[7, null]]]);
    await check("api/open-cursor#example", [
      ["id", "username"],
      [[1, "Alice"]],
    ]);
    await check("api/get-info#example", [["api-info", "0.0.0", "release"]]);
    await check("api/get-releases#example", [[["0.0.0", "release"]]]);
    await check("api/preview-seed#example", [[alice]]);
    await check("api/release#example", ["dev", "0.0.0"]);
    await check("api/rollback#example", ["dev", "0.0.0"]);
    await check("api/export#example", [
      ["notes-0.0.0.sqlite3", "application/vnd.sqlite3"],
    ]);
    await check("api/download#example", []);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download notes", exact: true }).click(),
    ]);
    assert.equal(download.suggestedFilename(), "notes-0.0.0.sqlite3");
    assert.equal(await download.failure(), null);
    await check("examples#save-a-note-and-mark-it-complete", [
      [{ body: "Send the invoice" }],
    ]);
  } finally {
    await page.close();
  }
}
