import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { openDB } from "web-sqlite-js";
import { SqliteEvent, type SqliteReqMsg } from "../../src/types/message";

const changes: unknown[] = [];
function observe({ type, detail }: CustomEvent) {
  changes.push([type, detail, Object.keys(window.sqlite!)]);
}

beforeEach(() => {
  changes.length = 0;
  window.addEventListener("web-sqlite:opened", observe);
  window.addEventListener("web-sqlite:closed", observe);
});

afterEach(async () => {
  vi.restoreAllMocks();
  window.removeEventListener("web-sqlite:opened", observe);
  window.removeEventListener("web-sqlite:closed", observe);
  for (const db of Object.values(window.sqlite!)) await db?.close();
});

it("publishes committed short names while preserving legacy identity", async () => {
  const users = await openDB("users");
  const snapshot = window.sqlite!;
  expect(Object.isFrozen(snapshot)).toBe(true);
  expect(Object.getPrototypeOf(snapshot)).toBeNull();
  expect(snapshot.users).toBe(users);
  expect(window.__web_sqlite.databases["users.sqlite3"].db).toBe(users);
  const orders = await openDB("orders.sqlite3");
  expect(Object.keys(snapshot)).toEqual(["users"]);
  const query = users.query("SELECT 1 AS ok");
  const close = users.close();
  await expect(openDB("users")).rejects.toThrow("already open");
  await expect(query).resolves.toEqual([{ ok: 1 }]);
  await close;
  expect(window.sqlite!.orders).toBe(orders);
  await orders.close();
  expect(changes).toEqual([
    ["web-sqlite:opened", { dbName: "users" }, ["users"]],
    ["web-sqlite:opened", { dbName: "orders" }, ["users", "orders"]],
    ["web-sqlite:closed", { dbName: "users" }, ["orders"]],
    ["web-sqlite:closed", { dbName: "orders" }, []],
  ]);
});

it("reserves before await, releases on failure and ignores stale closes", async () => {
  const failure = openDB("retry", {
    releases: [{ version: "bad", migrationSQL: "SELECT 1" }],
  });
  await expect(openDB("retry.sqlite3")).rejects.toThrow("already open");
  await expect(failure).rejects.toThrow("Invalid version");
  expect(changes).toEqual([]);
  const first = await openDB("retry");
  await first.close();
  const replacement = await openDB("retry.sqlite3");
  await first.close();
  expect(window.sqlite!.retry).toBe(replacement);
  expect(changes).toHaveLength(3);
});

it("keeps the reservation until a worker confirms close", async () => {
  const db = await openDB("blocked");
  vi.spyOn(Worker.prototype, "postMessage").mockImplementationOnce(function (
    this: Worker,
    message: SqliteReqMsg<unknown>,
  ) {
    expect(message.event).toBe(SqliteEvent.CLOSE);
    this.dispatchEvent(
      new MessageEvent("message", {
        data: {
          id: message.id,
          success: false,
          error: new Error("close failed"),
        },
      }),
    );
  });
  await expect(db.close()).rejects.toThrow("close failed");
  expect(window.sqlite!.blocked).toBe(db);
  await expect(openDB("blocked")).rejects.toThrow("already open");
  expect(changes).toHaveLength(1);
  await db.close();
  expect(changes).toHaveLength(2);
});

it("rejects a suffix without a database name before publishing a connection", async () => {
  await expect(openDB(".sqlite3")).rejects.toThrow(/non-empty/);
  expect(changes).toEqual([]);
  expect(Object.keys(window.sqlite!)).toEqual([]);
});

it("handles prototype keys, dots, repeated suffixes and whitespace", async () => {
  for (const [filename, key] of [
    ["__proto__", "__proto__"],
    ["constructor", "constructor"],
    ["foo.sqlite3.sqlite3", "foo.sqlite3"],
    [" x ", "x"],
  ]) {
    const db = await openDB(filename);
    expect(window.sqlite![key]).toBe(db);
    expect((await db.devTool.getInfo()).filename).toBe(key);
    await db.close();
    expect(window.sqlite![key]).toBeUndefined();
  }
});
