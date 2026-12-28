import { expect, test } from "vitest";
import { commands } from "vitest/browser";
import openDB from "web-sqlite-js";
import { versionDirectory } from "./opfs";

const fingerprint = async (file: Blob) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
    ),
  );

test("download saves the active migration's exported bytes in Chromium", async () => {
  const db = await openDB("download", {
    releases: [{ version: "1.2.0", migrationSQL: "CREATE TABLE entries(id)" }],
  });
  const button = document.createElement("button");
  try {
    await db.exec("INSERT INTO entries VALUES(1)");
    const file = await db.export();
    await expect(
      db.download({ signal: AbortSignal.abort() }),
    ).rejects.toMatchObject({
      name: "AbortError",
    });
    button.textContent = "Download SQLite";
    button.onclick = () => db.download();
    document.body.append(button);
    expect(await commands.downloadSnapshot()).toEqual({
      name: "download-1.2.0.sqlite3",
      digest: await fingerprint(file),
    });
  } finally {
    button.remove();
    await db.close();
  }
  await expect(db.download()).rejects.toThrow(/closed/i);
});

test("export keeps its bytes across writes, close and replacement", async () => {
  const db = await openDB("backup.sqlite3");
  const empty = await db.export();
  expect(empty.name).toBe("backup-0.0.0.sqlite3");
  expect(empty.size).toBe(0);
  await db.exec(
    "CREATE TABLE data(value BLOB); INSERT INTO data VALUES (randomblob(2400000))",
  );
  let changes = 0;
  const unsubscribe = db.onChange(() => changes++);
  const file = await db.export();
  expect(file).toBeInstanceOf(File);
  expect(file.type).toBe("application/vnd.sqlite3");
  expect(await file.slice(0, 16).text()).toBe("SQLite format 3\0");
  expect(file.size).toBeGreaterThan(2400000);
  const dir = await versionDirectory("backup");
  const handle = await dir.getFileHandle("0.0.0.sqlite3");
  const digest = await fingerprint(await handle.getFile());
  expect(changes).toBe(0);
  unsubscribe();
  await db.exec("UPDATE data SET value=randomblob(128)");
  await db.close();
  const other = await openDB("backup");
  await expect(db.export()).rejects.toThrow(/closed/i);
  expect(await fingerprint(file)).toEqual(digest);
  expect(await fingerprint(await other.export())).not.toEqual(digest);
  await other.close();
});

test("export respects transaction ownership, cancellation and database isolation", async () => {
  const db = await openDB("backup-transaction");
  const other = await openDB("backup-other");
  await db.exec("CREATE TABLE data(i); BEGIN; INSERT INTO data VALUES(1)");
  await expect(db.export()).rejects.toThrow(/transaction/i);
  await db.exec("COMMIT");
  const ctl = new AbortController();
  const transaction = db.transaction(async (tx) => {
    await tx.exec("INSERT INTO data VALUES(2)");
    expect((await other.export()).name).toBe("backup-other-0.0.0.sqlite3");
    ctl.abort();
  });
  const cancelled = expect(
    db.export({ signal: ctl.signal }),
  ).rejects.toMatchObject({ name: "AbortError" });
  const queued = db.export();
  await Promise.all([transaction, cancelled]);
  expect(await fingerprint(await queued)).toEqual(
    await fingerprint(await db.export()),
  );
  await expect(db.export({ signal: ctl.signal })).rejects.toMatchObject({
    name: "AbortError",
  });
  await db.exec("INSERT INTO data VALUES(3)");
  expect(await db.query("SELECT i FROM data ORDER BY i")).toEqual([
    { i: 1 },
    { i: 2 },
    { i: 3 },
  ]);
  await Promise.all([db.close(), other.close()]);
});

test("saved transaction methods cannot join an export or a later transaction", async () => {
  const db = await openDB("backup-expired-transaction");
  try {
    await db.exec("CREATE TABLE entries(n)");
    const saved = await db.transaction(async (tx) => tx.exec);
    let read = () => db.query("SELECT 1");
    await expect(
      db.transaction(async (tx) => {
        read = () => tx.query("SELECT 1");
        throw new Error("cancel");
      }),
    ).rejects.toThrow("cancel");
    await Promise.all([
      db.export(),
      expect(saved("INSERT INTO entries VALUES(1)")).rejects.toThrow(
        /no longer active/,
      ),
    ]);
    await db.transaction(async (tx) => {
      await expect(read()).rejects.toThrow(/no longer active/);
      await tx.exec("INSERT INTO entries VALUES(2)");
    });
    expect(await db.query("SELECT n FROM entries")).toEqual([{ n: 2 }]);
  } finally {
    await db.close();
  }
});

test("export tracks the active release including dev and rollback", async () => {
  const db = await openDB("backup-versions", {
    releases: [
      {
        version: "1.0.0",
        migrationSQL: "CREATE TABLE entries(id INTEGER PRIMARY KEY)",
      },
    ],
  });
  const first = await db.export();
  expect(first.name).toBe("backup-versions-1.0.0.sqlite3");
  await db.devTool.release({
    version: "1.1.0",
    migrationSQL: "CREATE TABLE notes(body)",
  });
  const dev = await db.export();
  expect(dev.name).toBe("backup-versions-1.1.0.sqlite3");
  const digest = await fingerprint(dev);
  await db.devTool.rollback("1.0.0");
  expect(await fingerprint(await db.export())).toEqual(
    await fingerprint(first),
  );
  await db.close();
  expect(await fingerprint(dev)).toEqual(digest);
});

test("aborting during byte capture releases the read lock without delivering a partial file", async () => {
  const db = await openDB("cancel-file");
  const controller = new AbortController();
  const original = Blob.prototype.slice;
  try {
    await db.exec(
      "CREATE TABLE records(value); INSERT INTO records VALUES(zeroblob(2500000))",
    );
    Blob.prototype.slice = function (...args) {
      const part = original.apply(this, args);
      if (
        this instanceof File &&
        this.name === "0.0.0.sqlite3" &&
        args[0] === 1048576
      )
        controller.abort();
      return part;
    };
    await expect(
      db.export({ signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    await db.exec("UPDATE records SET value=42");
    expect(await db.query("SELECT value FROM records")).toEqual([
      { value: 42 },
    ]);
  } finally {
    Blob.prototype.slice = original;
    await db.close();
  }
});
