import { expect, test } from "vitest";
import openDB from "../../dist/index.js";

test("the production Worker runs SQLite 3.55.0 and can constrain an existing column", async () => {
  const db = await openDB(`alter-${crypto.randomUUID()}.sqlite3`);
  try {
    expect(await db.query("SELECT sqlite_version() AS version")).toEqual([
      { version: "3.55.0" },
    ]);
    await db.exec(`
      CREATE TABLE users(name TEXT);
      INSERT INTO users VALUES ('Ada');
      ALTER TABLE users ALTER COLUMN name SET NOT NULL;
    `);
    await expect(db.exec("INSERT INTO users VALUES (NULL)")).rejects.toThrow(
      /NOT NULL/,
    );
    expect(await db.query("SELECT name FROM users")).toEqual([{ name: "Ada" }]);
  } finally {
    await db.close();
  }
});

test("the production Worker reopens OPFS virtual tables and preserves SQL types", async () => {
  const filename = `bundle-${crypto.randomUUID()}.sqlite3`;
  const db = await openDB(filename);
  try {
    await db.exec(`
      CREATE VIRTUAL TABLE docs USING fts5(body);
      CREATE VIRTUAL TABLE bounds USING rtree(id, lo, hi);
      INSERT INTO docs VALUES ('SQLite');
      INSERT INTO bounds VALUES (1, 2, 3);
    `);
  } finally {
    await db.close();
  }

  const reopened = await openDB(filename);
  try {
    const rows = await reopened.query(
      `SELECT d.body, json_extract(?, '$.n') AS n, ? AS i, ? AS bytes
       FROM docs AS d JOIN bounds AS b ON d.rowid = b.id
       WHERE docs MATCH 'sqlite' AND b.lo <= 2 AND b.hi >= 3`,
      ['{"n":42}', 9223372036854775807n, new Uint8Array([0, 255])],
    );
    expect(rows).toEqual([
      {
        body: "SQLite",
        n: 42,
        i: 9223372036854775807n,
        bytes: new Uint8Array([0, 255]),
      },
    ]);
  } finally {
    await reopened.close();
  }
});

test("the bundled VFS and migration copies use the same literal OPFS name", async () => {
  const name = "书店 #1?items " + crypto.randomUUID();
  const root = await navigator.storage.getDirectory();
  const initial = await openDB("  " + name + ".sqlite3  ");
  try {
    await initial.exec("CREATE TABLE books(id); INSERT INTO books VALUES (7)");
  } finally {
    await initial.close();
  }
  const db = await openDB(name, {
    releases: [
      { version: "1.0.0", migrationSQL: "ALTER TABLE books ADD COLUMN price" },
    ],
  });
  try {
    expect(await db.query("SELECT * FROM books")).toEqual([
      { id: 7, price: null },
    ]);
    const base = await root.getDirectoryHandle(name);
    const versions = await base.getDirectoryHandle("versions");
    for (const version of ["0.0.0", "1.0.0"]) {
      const file = await versions.getFileHandle(version + ".sqlite3");
      expect((await file.getFile()).size).toBeGreaterThan(100);
    }
    await expect(
      root.getDirectoryHandle(encodeURIComponent(name)),
    ).rejects.toMatchObject({ name: "NotFoundError" });
  } finally {
    await db.close();
  }
});

test("the production worker keeps snapshot reads independent and live writes bounded", async () => {
  const db = await openDB("inspection-bundle-" + crypto.randomUUID());
  try {
    await db.exec("CREATE TABLE events(id); INSERT INTO events VALUES(1)");
    const cursor = await db.devTool.openCursor("SELECT * FROM events");
    const live = await db.devTool.execute(
      "INSERT INTO events VALUES(2) RETURNING zeroblob(9000000) AS large",
      undefined,
      { signal: new AbortController().signal },
    );
    expect(live).toMatchObject({
      columns: ["large"],
      rows: [],
      changes: 1,
      truncated: true,
    });
    expect(await cursor.fetch()).toMatchObject({ rows: [[1]], done: true });
    expect(await db.query("SELECT * FROM events ORDER BY id")).toEqual([
      { id: 1 },
      { id: 2 },
    ]);
  } finally {
    await db.close();
  }
});
