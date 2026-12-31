import { expect, test } from "vitest";
import { openDB } from "../../src/main";
import type { LogEntry } from "../../src/types/DB";

test("a log role belongs only to the request that supplied it", async () => {
  const db = await openDB("roles-" + crypto.randomUUID());
  const logs: LogEntry[] = [];
  const stop = db.onLog((entry) => logs.push(entry));
  try {
    const sql = "SELECT sqlite_version() AS sqliteVersion";
    const auto = { role: "devTool" };
    await Promise.all([
      db.devTool.execute(sql),
      db.devTool.execute(sql, undefined, auto),
      db.query(sql),
      db.devTool.getInfo(auto),
      db.devTool.getInfo(),
      db.devTool.execute(sql, undefined, { role: "  " }),
    ]);
    expect(logs.map(({ data }) => data)).toMatchObject([
      { sql, source: "devtools" },
      { sql, source: "devtools", role: "devTool" },
      { sql, source: "app" },
      { sql, source: "internal", role: "devTool" },
      { sql, source: "internal" },
      { sql, source: "devtools" },
    ]);
    for (const index of [0, 2, 4, 5]) {
      expect(logs[index].data).not.toHaveProperty("role");
    }
    await db.devTool.getReleases(auto);
    expect(logs.at(-1)?.data).toMatchObject({
      source: "internal",
      role: "devTool",
    });
    await db.query(sql, undefined, { role: "" });
    expect(logs.at(-1)?.data).not.toHaveProperty("role");
    await db.transaction(async (tx) => {
      await tx.query(sql, undefined, auto);
      expect(logs.at(-1)?.data).toMatchObject({
        source: "app",
        role: "devTool",
        transactionId: expect.any(Number),
      });
      await tx.query(sql);
      expect(logs.at(-1)?.data).not.toHaveProperty("role");
    });
    await expect(
      db.devTool.execute("SELECT * FROM missing", undefined, auto),
    ).rejects.toThrow();
    expect(logs.at(-1)).toMatchObject({
      level: "error",
      data: { source: "devtools", role: "devTool" },
    });
  } finally {
    stop();
    await db.close();
  }
});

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

test("live results respect the 8 MiB value budget without replaying or failing writes", async () => {
  const db = await openDB("inspection-limit-" + crypto.randomUUID());
  try {
    const run = db.devTool.execute;
    const boundary = await run(
      "SELECT '浏览器' AS label, zeroblob(8388599) AS bytes",
    );
    expect(boundary.truncated).toBe(false);
    expect(boundary.rows[0][1]).toHaveLength(8388599);
    const mixed = await run(
      "WITH vals(n) AS (VALUES(1),(2),(3)) SELECT n, zeroblob(4194300) FROM vals",
    );
    expect(mixed.truncated).toBe(true);
    expect(mixed.rows).toHaveLength(1);
    expect(mixed.rows[0][0]).toBe(1);
    const huge = await run("SELECT zeroblob(104857600) AS payload");
    expect(huge).toMatchObject({
      columns: ["payload"],
      rows: [],
      truncated: true,
    });
    await db.exec("CREATE TABLE audit(id)");
    let changes = 0;
    db.onChange(() => changes++);
    const write = await run(
      "INSERT INTO audit VALUES(1) RETURNING zeroblob(8388609) AS huge; INSERT INTO audit VALUES(2)",
    );
    expect(write).toMatchObject({
      columns: ["huge"],
      rows: [],
      truncated: true,
      changes: 2,
    });
    expect(changes).toBe(1);
    expect(await db.query("SELECT * FROM audit")).toEqual([
      { id: 1 },
      { id: 2 },
    ]);
  } finally {
    await db.close();
  }
});

test("the live budget accommodates 10,000 rows of 96 numeric cells", async () => {
  const db = await openDB("inspection-wide-" + crypto.randomUUID());
  try {
    const fields = Array.from({ length: 96 }, (_, i) => "id+" + i).join(",");
    const result = await db.devTool.execute(
      "WITH RECURSIVE events(id) AS (VALUES(1) UNION ALL SELECT id+1 FROM events WHERE id<10000) SELECT " +
        fields +
        " FROM events",
    );
    expect(result.truncated).toBe(false);
    expect(result.rows).toHaveLength(10000);
    expect(result.rows[9999]).toHaveLength(96);
    expect(result.rows[9999][95]).toBe(10095);
  } finally {
    await db.close();
  }
});
