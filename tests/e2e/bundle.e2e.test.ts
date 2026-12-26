import { expect, test } from "vitest";
import openDB from "../../dist/index.js";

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
