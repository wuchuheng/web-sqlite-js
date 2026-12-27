import { expect, test } from "vitest";
import { openDB } from "../../src/main";

const query =
  "WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<100000) SELECT x FROM n";
const slow = query
  .replace("100000", "1000000000")
  .replace("SELECT x FROM n", "SELECT sum(x) FROM n");
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("cursor advances over 100,000 ordered rows and stays stable while the app writes", async () => {
  const db = await openDB("cursor-" + crypto.randomUUID());
  try {
    await db.exec(
      "CREATE TABLE events(id INTEGER PRIMARY KEY); INSERT INTO events " +
        query,
    );
    let changes = 0;
    db.onChange(() => changes++);
    const cursor = await db.devTool.openCursor(
      "SELECT id FROM events WHERE id >= ? ORDER BY id",
      [1],
    );
    expect(cursor.columns).toEqual(["id"]);
    await expect(cursor.fetch(1001)).rejects.toThrow(/1000/);
    await expect(db.devTool.openCursor("SELECT 1")).rejects.toThrow(/Close/);
    const initial = cursor.fetch();
    await expect(cursor.fetch()).rejects.toThrow(/in progress/);
    const first = await initial;
    expect(first.rows).toHaveLength(500);
    expect(first.done).toBe(false);
    expect(changes).toBe(0);
    await db.exec("DELETE FROM events WHERE id > 500");
    let expected = 1;
    let batch = first;
    for (;;) {
      for (const [id] of batch.rows) {
        if (id !== expected++)
          throw new Error("Out of sequence: " + String(id));
      }
      if (batch.done) break;
      batch = await cursor.fetch(500);
    }
    expect(batch.rows).toHaveLength(500);
    expect(expected).toBe(100001);
    expect(changes).toBe(1);
    expect(await db.query("SELECT count(*) AS n FROM events")).toEqual([
      { n: 500 },
    ]);
    await expect(cursor.fetch()).rejects.toThrow(/closed/);
    await cursor.close();
    await cursor.close();
  } finally {
    await db.close();
  }
});

test("snapshot preserves column order, bindings, comments and byte-limited batches", async () => {
  const db = await openDB("values-" + crypto.randomUUID());
  try {
    const run = db.devTool.openCursor;
    const values = await run(
      "/* ; */ SELECT :num AS a, :bytes AS a, ';' AS \"\", NULL AS b; -- ;",
      {
        ":num": 9223372036854775807n,
        ":bytes": new Uint8Array([0, 255]),
      },
    );
    expect(values.columns).toEqual(["a", "a", "", "b"]);
    expect(await values.fetch(1)).toMatchObject({
      rows: [[9223372036854775807n, new Uint8Array([0, 255]), ";", null]],
      done: true,
    });
    const empty = await run("SELECT 2 AS id WHERE 0");
    expect(empty.columns).toEqual(["id"]);
    expect(await empty.fetch()).toMatchObject({ rows: [], done: true });
    const large = await run(
      "WITH t(n) AS (VALUES(1),(2),(3)) SELECT n, zeroblob(1200000) FROM t",
    );
    for (let i = 1; i <= 3; i++) {
      const batch = await large.fetch();
      expect(batch.rows).toHaveLength(1);
      expect(batch.rows[0][0]).toBe(i);
      expect(batch.rows[0][1]).toHaveLength(1200000);
      expect(batch.done).toBe(i === 3);
    }
    const huge = await run("SELECT zeroblob(2097153)");
    await expect(huge.fetch()).rejects.toThrow(/2 MiB/);
    const explain = await run("EXPLAIN SELECT 1");
    expect((await explain.fetch()).rows.length).toBeGreaterThan(0);
  } finally {
    await db.close();
  }
});

test("rejects scripts, effects and attached files without executing them", async () => {
  const db = await openDB("deny-" + crypto.randomUUID());
  try {
    await db.exec("CREATE TABLE t(id)");
    for (const sql of [
      "INSERT INTO t VALUES(1) RETURNING id",
      "SELECT 1; DELETE FROM t",
      "SELECT 1; SELECT 2",
      "PRAGMA query_only=OFF",
      "ATTACH ':memory:' AS aux",
      "BEGIN",
      "SELECT 1\0; SELECT 2",
    ]) {
      await expect(db.devTool.openCursor(sql), sql).rejects.toThrow();
    }
    expect(await db.query("SELECT * FROM t")).toEqual([]);
    await db.exec("BEGIN");
    await expect(db.devTool.openCursor("SELECT 1")).rejects.toThrow();
    await db.exec("ROLLBACK");
  } finally {
    await db.close();
  }
});

test("aborting a private worker interrupts its slow read and leaves the app responsive", async () => {
  const db = await openDB("cancel-snapshot-" + crypto.randomUUID());
  try {
    const opening = new AbortController();
    const start = db.devTool.openCursor(query, undefined, {
      signal: opening.signal,
    });
    opening.abort();
    await expect(start).rejects.toMatchObject({ name: "AbortError" });
    const controller = new AbortController();
    const cursor = await db.devTool.openCursor(slow, undefined, {
      signal: controller.signal,
    });
    const pending = cursor.fetch();
    await delay(30);
    expect(await db.query("SELECT 1 AS x")).toEqual([{ x: 1 }]);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    const next = await db.devTool.openCursor("SELECT 2");
    await next.close();
    await next.close();
  } finally {
    await db.close();
  }
});

test("interrupts live SQL in SQLite, rolls back unfinished writes and retains previous commits", async () => {
  const db = await openDB("cancel-live-" + crypto.randomUUID());
  try {
    await db.exec("CREATE TABLE t(id)");
    let changes = 0;
    db.onChange(() => changes++);
    for (const sql of [
      slow,
      "INSERT INTO t VALUES(1); BEGIN; INSERT INTO t VALUES(2); " +
        slow +
        "; COMMIT; INSERT INTO t VALUES(3)",
    ]) {
      const controller = new AbortController();
      const pending = db.devTool.execute(sql, undefined, {
        signal: controller.signal,
      });
      // The app's normal five-second deadline must not disconnect a slow console read.
      setTimeout(() => controller.abort(), sql === slow ? 5250 : 100);
      await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    }
    expect(changes).toBe(1);
    expect(await db.query("SELECT * FROM t")).toEqual([{ id: 1 }]);
    const controller = new AbortController();
    await db.devTool.execute("INSERT INTO t VALUES(?)", [4], {
      signal: controller.signal,
    });
    controller.abort();
    await db.exec("INSERT INTO t VALUES(5)");
    expect(await db.query("SELECT * FROM t")).toEqual([
      { id: 1 },
      { id: 4 },
      { id: 5 },
    ]);
    expect(changes).toBe(3);
  } finally {
    await db.close();
  }
});

test("queued abort, version switches and same-name reopen cannot retarget inspection", async () => {
  const name = "queued-" + crypto.randomUUID();
  const db = await openDB(name);
  try {
    await db.exec("CREATE TABLE t(id)");
    const controller = new AbortController();
    const blocker = db.transaction(async (tx) => {
      await tx.exec("INSERT INTO t VALUES(1)");
      controller.abort();
    });
    const queued = db.devTool.execute("DELETE FROM t", undefined, {
      signal: controller.signal,
    });
    await Promise.all([
      blocker,
      expect(queued).rejects.toMatchObject({ name: "AbortError" }),
    ]);
    await expect(
      db.devTool.execute("DELETE FROM t", undefined, {
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({ name: "AbortError" });
    const cursor = await db.devTool.openCursor("SELECT id FROM t");
    const switching = db.devTool.release({
      version: "0.0.1",
      migrationSQL: "CREATE TABLE demo(x)",
    });
    const stale = db.devTool.execute("DELETE FROM t");
    await Promise.all([switching, expect(stale).rejects.toThrow(/changed/)]);
    await expect(cursor.fetch()).rejects.toMatchObject({ name: "AbortError" });
    expect(await db.query("SELECT id FROM t")).toEqual([{ id: 1 }]);
    const dev = await db.devTool.openCursor("SELECT * FROM demo");
    await db.devTool.rollback("0.0.0");
    await expect(dev.fetch()).rejects.toMatchObject({ name: "AbortError" });
    const live = await db.devTool.openCursor("SELECT id FROM t");
    await db.close();
    const reopened = await openDB(name);
    try {
      await expect(live.fetch()).rejects.toMatchObject({ name: "AbortError" });
      await expect(db.devTool.execute("DELETE FROM t")).rejects.toThrow(
        /changed/,
      );
      const replacement = await reopened.devTool.openCursor("SELECT * FROM t");
      await Promise.all([replacement.close(), replacement.close()]);
      expect(window.sqlite?.[name]).toBe(reopened);
      expect(await reopened.query("SELECT * FROM t")).toEqual([{ id: 1 }]);
    } finally {
      await reopened.close();
    }
  } finally {
    await db.close();
  }
});
