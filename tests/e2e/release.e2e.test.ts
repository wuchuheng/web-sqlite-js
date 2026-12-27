import { describe, test, expect } from "vitest";
import openDB from "web-sqlite-js";
import { entryNames, versionDirectory } from "./opfs";

describe("release and devTool e2e tests", () => {
  test("should apply releases and open the latest version", async () => {
    const filename = "release-apply";
    const db = await openDB(filename, {
      releases: [
        {
          version: "0.0.1",
          migrationSQL:
            "CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT);",
          seedSQL: "INSERT INTO items (id, name) VALUES (1, 'base');",
        },
        {
          version: "0.0.2",
          migrationSQL: "ALTER TABLE items ADD COLUMN note TEXT;",
          seedSQL:
            "INSERT INTO items (id, name, note) VALUES (2, 'next', 'note');",
        },
      ],
    });

    const rows = await db.query<{
      id: number;
      name: string;
      note: string | null;
    }>("SELECT id, name, note FROM items ORDER BY id");

    expect(rows).toEqual([
      { id: 1, name: "base", note: null },
      { id: 2, name: "next", note: "note" },
    ]);

    await db.close();

    const versions = await versionDirectory(filename);
    expect(await entryNames(versions)).toEqual([
      "0.0.0.sqlite3",
      "0.0.1.sqlite3",
      "0.0.2.sqlite3",
    ]);
  });

  test("should throw on release hash mismatch", async () => {
    const filename = "release-hash.sqlite3";
    const db = await openDB(filename, {
      releases: [
        {
          version: "0.0.1",
          migrationSQL: "CREATE TABLE t (id INTEGER PRIMARY KEY);",
        },
      ],
    });
    await db.close();

    await expect(
      openDB(filename, {
        releases: [
          {
            version: "0.0.1",
            migrationSQL: "CREATE TABLE t2 (id INTEGER PRIMARY KEY);",
          },
        ],
      }),
    ).rejects.toThrow(/hash mismatch/i);
  });

  test("should release dev versions and rollback", async () => {
    const filename = "devtool-release";
    const db = await openDB(filename, {
      releases: [
        {
          version: "0.0.1",
          migrationSQL:
            "CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT);",
          seedSQL: "INSERT INTO notes (id, body) VALUES (1, 'base');",
        },
      ],
    });

    await db.devTool.release({
      version: "0.0.2",
      migrationSQL: "ALTER TABLE notes ADD COLUMN tag TEXT;",
      seedSQL: "INSERT INTO notes (id, body, tag) VALUES (2, 'dev1', 't1');",
    });

    await db.devTool.release({
      version: "0.0.3",
      migrationSQL:
        "INSERT INTO notes (id, body, tag) VALUES (3, 'dev2', 't2');",
    });

    let rows = await db.query<{ id: number }>("SELECT id FROM notes");
    expect(rows).toHaveLength(3);

    const versions = await versionDirectory(filename);
    expect(await entryNames(versions)).toEqual([
      "0.0.0.sqlite3",
      "0.0.1.sqlite3",
      "0.0.2.dev.sqlite3",
      "0.0.3.dev.sqlite3",
    ]);
    await db.devTool.rollback("0.0.2");

    rows = await db.query<{ id: number }>("SELECT id FROM notes");
    expect(rows).toHaveLength(2);

    expect(await entryNames(versions)).toEqual([
      "0.0.0.sqlite3",
      "0.0.1.sqlite3",
      "0.0.2.dev.sqlite3",
    ]);

    await expect(db.devTool.rollback("0.0.0")).rejects.toThrow("below");

    await db.close();
  });
});
