import { expect, test } from "vitest";
import openDB, { type DatabaseChange } from "../../src/main";

test("commit scopes follow SQLite identifiers, triggers, transactions and fallback", async () => {
  const db = await openDB(crypto.randomUUID());
  const events: DatabaseChange[] = [];
  db.onChange((change) => events.push(change));
  try {
    await db.exec(`CREATE TABLE "Odd Name"(id INTEGER PRIMARY KEY) WITHOUT ROWID;
      CREATE TABLE audit(n);
      CREATE TABLE other(n);
      CREATE TRIGGER log_add AFTER INSERT ON "Odd Name" BEGIN
        INSERT INTO audit VALUES (new.id);
      END;`);
    expect(events.splice(0)).toEqual([{ tables: null }]);
    await db.transaction(async (tx) => {
      await tx.exec('INSERT INTO "odd name" VALUES (1), (2)');
      await tx.exec('UPDATE "Odd Name" SET id = id + 10');
      expect(events).toEqual([]);
    });
    expect(events.splice(0)).toEqual([{ tables: ["Odd Name", "audit"] }]);
    await db.exec("BEGIN; DELETE FROM other; ROLLBACK");
    await db.query("SELECT * FROM audit");
    await db.devTool.previewSeed("DELETE FROM audit");
    expect(events).toEqual([]);
    await db.query("UPDATE audit SET n = 3 RETURNING n");
    expect(events.splice(0)).toEqual([{ tables: ["audit"] }]);
    await expect(
      db.devTool.execute(
        "DELETE FROM audit; INSERT INTO other VALUES (1); broken",
      ),
    ).rejects.toThrow();
    expect(events.splice(0)).toEqual([{ tables: ["audit", "other"] }]);
    await db.exec(
      "BEGIN; INSERT INTO other VALUES(2); CREATE TABLE extra(n); COMMIT",
    );
    expect(events.splice(0)).toEqual([{ tables: null }]);
    await db.exec(`BEGIN;
      INSERT INTO audit VALUES (4);
      SAVEPOINT nested;
      INSERT INTO other VALUES (5);
      ROLLBACK TO nested;
      COMMIT;`);
    expect(events.splice(0)).toEqual([{ tables: null }]);
    await db.exec("INSERT INTO other VALUES (3)");
    expect(events).toEqual([{ tables: ["other"] }]);
  } finally {
    await db.close();
  }
});
