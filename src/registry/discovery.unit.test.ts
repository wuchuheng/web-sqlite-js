import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("shares reservations and initializes once across independent module loads", async () => {
  vi.stubGlobal("window", new EventTarget());
  const snapshots: unknown[] = [];
  window.addEventListener("web-sqlite:ready", () =>
    snapshots.push(window.sqlite),
  );
  const first = await import("./database-registry");
  first.DatabaseRegistry.acquireLock("users");
  vi.resetModules();
  const second = await import("./database-registry");
  expect(snapshots).toEqual([{}]);
  expect(second.DatabaseRegistry).toBe(first.DatabaseRegistry);
  expect(() => second.DatabaseRegistry.acquireLock("users.sqlite3")).toThrow(
    "already open",
  );
});

it("leaves an occupied global untouched and retains legacy discovery", async () => {
  const existing = { other: true };
  vi.stubGlobal(
    "window",
    Object.assign(new EventTarget(), { sqlite: existing }),
  );
  const ready = vi.fn();
  window.addEventListener("web-sqlite:ready", ready);
  await import("./database-registry");
  expect(window.sqlite).toBe(existing);
  expect(window.__web_sqlite.databases).toEqual({});
  expect(ready).not.toHaveBeenCalled();
});
