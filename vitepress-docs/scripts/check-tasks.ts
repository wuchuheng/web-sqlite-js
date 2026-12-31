import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";

// Run the same user journey in each adapter and the standalone HTML page.
export async function checkTasks(page: Page, app: Locator) {
  const button = (name: string) =>
    app.getByRole("button", { name, exact: true });
  const input = app.getByLabel("New task", { exact: true });
  const rows = app.locator("li label span");
  const first = app.locator("li").first();
  async function expectRows(titles: string[]) {
    if (titles.length)
      await rows
        .nth(titles.length - 1)
        .filter({ hasText: titles[titles.length - 1] })
        .waitFor();
    else await app.getByText("No tasks yet.").waitFor();
    await rows.nth(titles.length).waitFor({ state: "hidden" });
    await app.locator(".add:not([hidden]) button:enabled").first().waitFor();
    assert.deepEqual(await rows.allTextContents(), titles, page.url());
  }

  await app.getByText("No tasks yet.").waitFor();
  const title = "Pack, find Sam's map";
  for (let i = 1; i <= 2; i++) {
    await input.fill(title);
    await input.press("Enter");
    await button("Active " + i).waitFor();
    assert.ok(
      await input.evaluate((el) => el === el.ownerDocument.activeElement),
    );
  }
  await expectRows([title, title]);

  const editor = app.getByLabel("Edit task", { exact: true });
  await first.getByText("Edit").click();
  await editor.fill("Discard this edit");
  await editor.press("Escape");
  await expectRows([title, title]);
  await first.getByText("Edit").click();
  await editor.fill("Tickets");
  await editor.press("Enter");
  await expectRows(["Tickets", title]);
  await first.getByRole("checkbox").click();
  await button("Completed 1").click();
  await expectRows(["Tickets"]);
  await page.reload();
  await app.getByText("1 remaining", { exact: true }).waitFor();
  assert.ok(await first.getByRole("checkbox").isChecked());
  await first.getByRole("checkbox").click();
  await button("Active 2").click();
  await expectRows(["Tickets", title]);

  await input.fill("Next draft");
  await button("Batch add").click();
  await app.getByLabel("Task titles").fill("Sun hat\n\n  Water  ");
  await button("Add tasks").click();
  await expectRows(["Tickets", title, "Sun hat", "Water"]);
  assert.equal(await input.inputValue(), "Next draft");
  await first.getByText("Delete").click();
  await expectRows([title, "Sun hat", "Water"]);
  await button("Undo").click();
  await expectRows(["Tickets", title, "Sun hat", "Water"]);
  await button("Complete all").click();
  await button("Completed 4").click();
  await expectRows(["Tickets", title, "Sun hat", "Water"]);
  await button("Clear completed").click();
  await expectRows([]);
  await button("Undo").click();
  await expectRows(["Tickets", title, "Sun hat", "Water"]);
  await page.reload();
  await button("Completed 4").waitFor();
  assert.equal(await app.locator("li input:checked").count(), 4);

  // Another tab replaces the last task while the old list is still visible.
  await app.evaluate(async () => {
    const [name, db] = Object.entries(window.sqlite!)[0];
    const table = name === "tutorial-tasks" ? "tasks" : "todos";
    await db.exec(
      `DELETE FROM ${table} WHERE id = (SELECT max(id) FROM ${table})`,
    );
    await db.exec(`INSERT INTO ${table}(title, done) VALUES ('New task', 1)`);
  });
  await button("Clear completed").click();
  await app.getByText(/changed elsewhere/).waitFor();
  await expectRows(["Tickets", title, "Sun hat", "New task"]);
}
