import { expect, test } from "vitest";
import { openDB, type DatabaseChange } from "../../src/main";

const key = Symbol.for("web-sqlite-js.readonly");

test("adapter reads reject effects before execution and leave the connection usable", async () => {
  const db = await openDB("adapter-" + crypto.randomUUID());
  const read = (db as typeof db & { [key]: typeof db.query })[key];
  try {
    await db.exec(
      "CREATE TABLE t(id INTEGER PRIMARY KEY); INSERT INTO t VALUES(1)",
    );
    const changes: DatabaseChange[] = [];
    db.onChange((change) => changes.push(change));
    for (const sql of [
      "INSERT INTO t VALUES(2) RETURNING id",
      "WITH x AS (SELECT 1) DELETE FROM t RETURNING id",
      "SELECT 1; DELETE FROM t",
      "SELECT 1; SELECT 2",
      "SELECT 1; PRAGMA query_only=ON",
      "PRAGMA query_only=OFF",
      "ATTACH ':memory:' AS aux",
      "BEGIN",
      "SELECT 1\0; SELECT 2",
      "/* empty */",
      "SELECT abs(-9223372036854775808)",
    ]) {
      await expect(read(sql), sql).rejects.toThrow();
    }
    await expect(read("SELECT :n", { ":bad": 1 })).rejects.toThrow();
    expect(await db.query("SELECT * FROM t")).toEqual([{ id: 1 }]);
    expect(await db.query("PRAGMA query_only")).toEqual([{ query_only: 0 }]);
    expect(
      await db.query(
        "SELECT name FROM pragma_database_list WHERE name = 'aux'",
      ),
    ).toEqual([]);
    expect(changes).toHaveLength(0);

    expect(await read("SELECT * FROM t WHERE id = ?", [2])).toEqual([]);
    expect(await db.query("INSERT INTO t VALUES(2) RETURNING id")).toEqual([
      { id: 2 },
    ]);
    await db.transaction(async (tx) => {
      await tx.exec("INSERT INTO t VALUES(3)");
    });
    expect(changes).toEqual([{ tables: ["t"] }, { tables: ["t"] }]);
    expect(await read("SELECT id FROM t ORDER BY id")).toEqual([
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
  } finally {
    await db.close();
  }
});

test("adapter reads use SQLite statement boundaries and preserve bound values", async () => {
  const db = await openDB("adapter-values-" + crypto.randomUUID());
  const read = (db as typeof db & { [key]: typeof db.query })[key];
  try {
    const bytes = new Uint8Array([0, 255]);
    const text = "O'Neil; DROP TABLE t; --";
    const n = 9223372036854775807n;
    expect(
      await read(
        "/* ; */ SELECT :s AS name, :n AS n, :b AS bytes, ';' AS sep; -- ;",
        { ":s": text, ":n": n, ":b": bytes },
      ),
    ).toEqual([{ name: text, n, bytes, sep: ";" }]);
    expect(
      await read(
        "WITH RECURSIVE x(n) AS (VALUES(1) UNION ALL SELECT n + 1 FROM x WHERE n < 3) SELECT sum(n) AS total, ? AS bytes FROM x",
        [bytes.buffer],
      ),
    ).toEqual([{ total: 6, bytes }]);
  } finally {
    await db.close();
  }
});
