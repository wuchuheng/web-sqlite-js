import { expect, test } from "vitest";
import { openDB } from "../../src/main";
import type { LogEntry } from "../../src/types/DB";

test("inspection preserves SQL values, column order, empty headers and single execution", async () => {
  const db = await openDB("inspect-" + crypto.randomUUID());
  try {
    const result = await db.devTool.execute(
      "CREATE TABLE t(id INTEGER PRIMARY KEY, a, b); INSERT INTO t(a, b) VALUES (?, ?) RETURNING id, a AS same, b AS same, NULL AS missing",
      [9223372036854775807n, new Uint8Array([0, 255])],
    );
    expect(result).toMatchObject({
      columns: ["id", "same", "same", "missing"],
      rows: [[1, 9223372036854775807n, new Uint8Array([0, 255]), null]],
      changes: 1,
      lastInsertRowid: 1,
      truncated: false,
    });
    expect(result.duration).toBeGreaterThanOrEqual(0);
    expect(await db.query("SELECT count(*) AS n FROM t")).toEqual([{ n: 1 }]);
    expect(
      await db.devTool.execute(
        "WITH x AS (SELECT * FROM t) SELECT * FROM x WHERE 0",
      ),
    ).toMatchObject({ columns: ["id", "a", "b"], rows: [], changes: 0 });
    expect(
      (await db.devTool.execute("PRAGMA table_info(t)")).rows,
    ).toHaveLength(3);
    const large = await db.devTool.execute(
      "WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<10005) SELECT x FROM n",
    );
    expect(large.truncated).toBe(true);
    expect(large.rows).toHaveLength(10000);
  } finally {
    await db.close();
  }
});

test("local commit invalidation is distinct from log streaming and ignores rolled back changes", async () => {
  const db = await openDB("commits-" + crypto.randomUUID());
  try {
    let count = 0;
    const logs: LogEntry[] = [];
    db.onLog((entry) => logs.push(entry));
    const stop = db.onChange(() => {
      count++;
    });
    await db.exec("CREATE TABLE t(n INTEGER)");
    expect(count).toBe(1);
    await db.transaction(async (tx) => {
      await tx.exec("INSERT INTO t VALUES (?)", [1]);
      await tx.query("INSERT INTO t VALUES (2) RETURNING n");
      expect(count).toBe(1);
    });
    expect(count).toBe(2);
    await expect(
      db.transaction(async (tx) => {
        await tx.exec("DELETE FROM t");
        throw new Error("cancel");
      }),
    ).rejects.toThrow("cancel");
    await db.query("SELECT * FROM t");
    await db.devTool.execute("SELECT * FROM t");
    await expect(db.query("SELECT * FROM missing")).rejects.toThrow();
    await expect(db.devTool.execute("BEGIN; DELETE FROM t")).rejects.toThrow(
      /unfinished/,
    );
    expect(count).toBe(2);
    expect(await db.query("SELECT * FROM t")).toEqual([{ n: 1 }, { n: 2 }]);
    await db.devTool.execute("BEGIN; INSERT INTO t VALUES (3); COMMIT");
    expect(count).toBe(3);
    expect(logs).toContainEqual(
      expect.objectContaining({
        level: "error",
        data: expect.objectContaining({
          sql: "SELECT * FROM missing",
          source: "app",
        }),
      }),
    );
    expect(logs).toContainEqual(
      expect.objectContaining({
        level: "debug",
        data: expect.objectContaining({
          source: "devtools",
          sql: "SELECT * FROM t",
        }),
      }),
    );
    expect(logs).toContainEqual(
      expect.objectContaining({
        data: expect.objectContaining({
          transactionId: expect.any(Number),
          sql: "INSERT INTO t VALUES (?)",
        }),
      }),
    );
    stop();
    stop();
    await db.exec("DELETE FROM t");
    expect(count).toBe(3);
  } finally {
    await db.close();
  }
});
