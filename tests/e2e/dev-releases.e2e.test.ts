import { expect, it, vi } from "vitest";
import openDB from "../../src/main";
import { version as libraryVersion } from "../../package.json";
import { entryNames, versionDirectory } from "./opfs";

const base = {
  version: "1.0.0",
  migrationSQL: "CREATE TABLE notes(id INTEGER PRIMARY KEY, body TEXT)",
  seedSQL: "INSERT INTO notes VALUES(1, 'original')",
};
const first = {
  version: "1.0.1",
  migrationSQL: "ALTER TABLE notes ADD COLUMN tag TEXT",
  seedSQL: "UPDATE notes SET tag = 'dev'",
};

it("reopens the actual development copy and can roll back to dev and release files", async () => {
  const name = crypto.randomUUID();
  const filename = name + ".sqlite3";
  let db = await openDB(name, { releases: [base] });
  try {
    const initial = await db.devTool.getInfo();
    expect(initial).toEqual({
      filename: name,
      libraryVersion,
      mode: "release",
      version: base.version,
      sqliteVersion: (
        await db.query<{ v: string }>("SELECT sqlite_version() AS v")
      )[0].v,
    });
    const events = vi.fn();
    db.onChange(events);
    await db.devTool.release(first);
    expect(events).toHaveBeenCalledTimes(1);
    expect(events).toHaveBeenCalledWith({ tables: null });
    await db.close();

    db = await openDB(filename, { releases: [base] });
    expect(await db.devTool.getInfo()).toEqual({
      ...initial,
      mode: "dev",
      version: first.version,
    });
    expect(await db.devTool.getReleases()).toEqual([
      { version: "0.0.0", mode: "release", migrationSQL: "", seedSQL: null },
      { ...base, mode: "release" },
      { ...first, mode: "dev" },
    ]);
    const record = window.__web_sqlite.databases[filename];
    expect(record.db).toBe(db);
    expect(record.migrationSQL.get(first.version)).toBe(first.migrationSQL);
    expect(await db.query("SELECT tag FROM notes")).toEqual([{ tag: "dev" }]);

    const changes = vi.fn();
    db.onChange(changes);
    const versions = await versionDirectory(name);
    await expect(
      db.devTool.release({ version: "1.0.2", migrationSQL: "INVALID" }),
    ).rejects.toThrow();
    expect(changes).not.toHaveBeenCalled();
    await expect(
      versions.getFileHandle("1.0.2.dev.sqlite3"),
    ).rejects.toMatchObject({
      name: "NotFoundError",
    });
    expect(await db.query("SELECT tag FROM notes")).toEqual([{ tag: "dev" }]);
    await db.devTool.release({
      version: "1.0.2",
      migrationSQL: "UPDATE notes SET tag = 'newer'",
    });
    await expect(
      db.devTool.rollback(base.version, first.version),
    ).rejects.toThrow("active version changed");
    await expect(
      db.devTool.release(
        { version: "1.0.3", migrationSQL: "DROP TABLE notes" },
        first.version,
      ),
    ).rejects.toThrow("active version changed");
    expect(await db.query("SELECT tag FROM notes")).toEqual([{ tag: "newer" }]);
    await db.devTool.rollback(first.version, "1.0.2");
    expect(await db.query("SELECT tag FROM notes")).toEqual([{ tag: "dev" }]);
    await db.devTool.rollback(base.version);
    expect(await db.devTool.getInfo()).toEqual(initial);
    expect(await db.query("SELECT * FROM notes")).toEqual([
      { id: 1, body: "original" },
    ]);
    expect(await db.devTool.getReleases()).toHaveLength(2);
    expect(changes).toHaveBeenCalledTimes(3);
    expect(changes).toHaveBeenLastCalledWith({ tables: null });
    await expect(db.devTool.rollback("0.0.0")).rejects.toThrow("below");
    for (const map of [
      record.migrationSQL,
      record.seedSQL,
      record.originalMigrationSQL,
      record.originalSeedSQL,
    ]) {
      expect([...map.keys()]).toEqual([base.version]);
    }
    expect(await entryNames(versions)).toEqual([
      "0.0.0.sqlite3",
      "1.0.0.sqlite3",
    ]);
  } finally {
    await db.close();
  }
});

it("requires rollback before a formal release can follow a development copy", async () => {
  const name = crypto.randomUUID();
  const next = {
    version: "2.0.0",
    migrationSQL: "ALTER TABLE notes ADD COLUMN completed INTEGER DEFAULT 0",
  };
  let db = await openDB(name, { releases: [base] });
  try {
    await db.devTool.release(first);
    await db.close();
    await expect(openDB(name, { releases: [base, next] })).rejects.toThrow(
      'db.devTool.rollback("1.0.0")',
    );
    db = await openDB(name, { releases: [base] });
    expect(await db.query("SELECT tag FROM notes")).toEqual([{ tag: "dev" }]);
    await db.devTool.rollback(base.version);
    await db.close();
    db = await openDB(name, { releases: [base, next] });
    expect(await db.query("SELECT * FROM notes")).toEqual([
      { id: 1, body: "original", completed: 0 },
    ]);
  } finally {
    await db.close();
  }
});

it("preserves manual application transactions while switching or previewing", async () => {
  const db = await openDB(crypto.randomUUID());
  try {
    await db.exec("CREATE TABLE notes(id INTEGER PRIMARY KEY, body TEXT)");
    await db.devTool.release(first, "0.0.0");
    const before = await db.devTool.getReleases();
    await db.exec("BEGIN; INSERT INTO notes(id, body) VALUES (1, 'pending')");
    await expect(
      db.devTool.release({
        version: "2.0.0",
        migrationSQL: "DROP TABLE notes",
      }),
    ).rejects.toThrow(/transaction/);
    await expect(db.devTool.rollback("0.0.0")).rejects.toThrow(/transaction/);
    await expect(db.devTool.previewSeed("DELETE FROM notes")).rejects.toThrow(
      /transaction/,
    );
    expect(await db.devTool.getReleases()).toEqual(before);
    await db.exec("COMMIT");
    expect(await db.query("SELECT body FROM notes")).toEqual([
      { body: "pending" },
    ]);
    await db.devTool.rollback("0.0.0");
    expect(await db.query("SELECT * FROM notes")).toEqual([]);
  } finally {
    await db.close();
  }
});

it("previews seeds on a disposable copy without writing files or switching versions", async () => {
  const name = crypto.randomUUID();
  const db = await openDB(name, { releases: [base] });
  try {
    const before = await db.devTool.getReleases();
    const versions = await versionDirectory(name);
    const files = await entryNames(versions);
    const changed = vi.fn();
    db.onChange(changed);
    await db.devTool.previewSeed(
      "BEGIN; DELETE FROM notes; COMMIT; DROP TABLE notes",
    );
    await expect(
      db.devTool.previewSeed("INSERT INTO notes VALUES(1,'duplicate')"),
    ).rejects.toThrow(/UNIQUE/);
    await expect(
      db.devTool.previewSeed("ATTACH DATABASE 'other.sqlite3' AS other"),
    ).rejects.toThrow(/SQLITE_AUTH/);
    await expect(
      db.devTool.previewSeed("VACUUM INTO 'other.sqlite3'"),
    ).rejects.toThrow(/SQLITE_AUTH/);
    await expect(db.devTool.previewSeed(" ")).rejects.toThrow(/non-empty/);
    await expect(db.devTool.previewSeed("BEGIN")).rejects.toThrow(
      /unfinished transaction/,
    );
    await expect(
      db.devTool.previewSeed("PRAGMA user_version = 4"),
    ).rejects.toThrow(/SQLITE_AUTH/);
    expect(await db.devTool.getReleases()).toEqual(before);
    expect(await entryNames(versions)).toEqual(files);
    expect(await db.query("SELECT * FROM notes")).toEqual([
      { id: 1, body: "original" },
    ]);
    expect(changed).not.toHaveBeenCalled();
  } finally {
    await db.close();
  }
});

it("reapplies the tested SQL as a formal release without carrying over dev-only rows", async () => {
  const name = crypto.randomUUID();
  let db = await openDB(name, { releases: [base] });
  try {
    await db.devTool.release(first);
    await db.exec("INSERT INTO notes(id,body) VALUES(2,'test data')");
    await db.close();
    await expect(openDB(name, { releases: [base, first] })).rejects.toThrow(
      'db.devTool.rollback("1.0.0")',
    );
    db = await openDB(name, { releases: [base] });
    await db.devTool.rollback(base.version, first.version);
    await db.close();
    db = await openDB(name, { releases: [base, first] });
    expect(await db.devTool.getInfo()).toMatchObject({
      version: first.version,
      mode: "release",
    });
    expect(await db.query("SELECT * FROM notes")).toEqual([
      { id: 1, body: "original", tag: "dev" },
    ]);
    expect(await entryNames(await versionDirectory(name))).toEqual([
      "0.0.0.sqlite3",
      "1.0.0.sqlite3",
      "1.0.1.sqlite3",
    ]);
  } finally {
    await db.close();
  }
});
