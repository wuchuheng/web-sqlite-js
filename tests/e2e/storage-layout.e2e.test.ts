import { expect, test } from "vitest";
import openDB from "web-sqlite-js";
import { entryNames, versionDirectory } from "./opfs";

async function writeMarker(
  directory: FileSystemDirectoryHandle,
  filename: string,
) {
  const handle = await directory.getFileHandle(filename, { create: true });
  const writable = await handle.createWritable();
  await writable.write("original " + filename);
  await writable.close();
}

test("opening either spelling creates a separate database and leaves old storage intact", async () => {
  const name = crypto.randomUUID();
  const root = await navigator.storage.getDirectory();
  const previous = await root.getDirectoryHandle(name + ".sqlite3", {
    create: true,
  });
  const files = [
    "0.0.0.sqlite3",
    "0.0.1.dev.sqlite3",
    "default.sqlite3",
    "release.sqlite3",
  ];
  for (const file of files) await writeMarker(previous, file);

  let db = await openDB(name + ".sqlite3");
  try {
    await db.exec(
      "CREATE TABLE notes(body TEXT); INSERT INTO notes VALUES ('new')",
    );
    await db.close();
    db = await openDB(name);
    expect(await db.query("SELECT * FROM notes")).toEqual([{ body: "new" }]);
  } finally {
    await db.close();
  }

  const current = await root.getDirectoryHandle(name);
  expect(await entryNames(current)).toEqual(["metadata.sqlite3", "versions"]);
  expect(await entryNames(await versionDirectory(name))).toEqual([
    "0.0.0.sqlite3",
  ]);
  expect(await entryNames(previous)).toEqual(files);
  for (const file of files) {
    const handle = await previous.getFileHandle(file);
    expect(await (await handle.getFile()).text()).toBe("original " + file);
  }
});

test.each(["release.sqlite3", "default.sqlite3"])(
  "rejects a repeated suffix when the target directory contains %s",
  async (file) => {
    const name = crypto.randomUUID();
    const root = await navigator.storage.getDirectory();
    const previous = await root.getDirectoryHandle(name + ".sqlite3", {
      create: true,
    });
    await writeMarker(previous, file);

    await expect(openDB(name + ".sqlite3.sqlite3")).rejects.toThrow(
      "already in use",
    );
    expect(window.sqlite?.[name + ".sqlite3"]).toBeUndefined();
    expect(await entryNames(previous)).toEqual([file]);
    const handle = await previous.getFileHandle(file);
    expect(await (await handle.getFile()).text()).toBe("original " + file);
  },
);

test("separate databases keep independent data, version files and migration histories", async () => {
  const leftName = crypto.randomUUID();
  const rightName = crypto.randomUUID();
  const migrationSQL = "CREATE TABLE items(label TEXT)";
  const leftRelease = {
    version: "0.0.1",
    migrationSQL,
    seedSQL: "INSERT INTO items VALUES ('left')",
  };
  const rightRelease = {
    ...leftRelease,
    seedSQL: "INSERT INTO items VALUES ('right')",
  };
  const left = await openDB(leftName, { releases: [leftRelease] });
  const right = await openDB(rightName, { releases: [rightRelease] });
  try {
    await left.devTool.release({
      version: "0.0.2",
      migrationSQL: "ALTER TABLE items ADD COLUMN test INTEGER DEFAULT 1",
    });
    expect(await left.query("SELECT * FROM items")).toEqual([
      { label: "left", test: 1 },
    ]);
    expect(await right.query("SELECT * FROM items")).toEqual([
      { label: "right" },
    ]);
    expect((await right.devTool.getReleases()).at(-1)).toEqual({
      ...rightRelease,
      mode: "release",
    });
    expect(await entryNames(await versionDirectory(leftName))).toContain(
      "0.0.2.dev.sqlite3",
    );
    expect(await entryNames(await versionDirectory(rightName))).toEqual([
      "0.0.0.sqlite3",
      "0.0.1.sqlite3",
    ]);
    await left.devTool.rollback(leftRelease.version);
    expect(await left.query("SELECT * FROM items")).toEqual([
      { label: "left" },
    ]);
    expect(await right.query("SELECT * FROM items")).toEqual([
      { label: "right" },
    ]);
  } finally {
    await Promise.all([left.close(), right.close()]);
  }
});

test("a release copies existing rows without modifying the initial version file", async () => {
  const name = crypto.randomUUID();
  const release = {
    version: "0.0.1",
    migrationSQL: "ALTER TABLE notes ADD COLUMN tag TEXT",
    seedSQL: "UPDATE notes SET tag = 'new'",
  };
  let db = await openDB(name);
  try {
    await db.exec(
      "CREATE TABLE notes(body TEXT); INSERT INTO notes VALUES ('original')",
    );
    await db.close();
    const versions = await versionDirectory(name);
    const initial = await versions.getFileHandle("0.0.0.sqlite3");
    const before = new Uint8Array(
      await (await initial.getFile()).arrayBuffer(),
    );
    db = await openDB(name, { releases: [release] });
    expect(await db.query("SELECT * FROM notes")).toEqual([
      { body: "original", tag: "new" },
    ]);
    await db.exec("INSERT INTO notes(body) VALUES ('later')");
    await db.close();
    const after = new Uint8Array(await (await initial.getFile()).arrayBuffer());
    expect(after).toEqual(before);

    db = await openDB(name, { releases: [release] });
    expect(await db.query("SELECT * FROM notes ORDER BY rowid")).toEqual([
      { body: "original", tag: "new" },
      { body: "later", tag: null },
    ]);
    expect((await db.devTool.getReleases()).at(-1)).toEqual({
      ...release,
      mode: "release",
    });
  } finally {
    await db.close();
  }
});

test("retries an interrupted first open without replacing a missing database", async () => {
  const name = crypto.randomUUID();
  const root = await navigator.storage.getDirectory();
  const base = await root.getDirectoryHandle(name, { create: true });
  const versions = await base.getDirectoryHandle("versions", { create: true });
  const db = await openDB(name);
  try {
    await db.exec("CREATE TABLE books(id)");
  } finally {
    await db.close();
  }
  await versions.removeEntry("0.0.0.sqlite3");
  await expect(openDB(name)).rejects.toMatchObject({ name: "NotFoundError" });
  expect(await entryNames(versions)).toEqual([]);
});
