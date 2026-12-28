import { expect, test, vi } from "vitest";
import {
  Connection,
  bindings,
  sameBindings,
} from "../../src/frameworks/connection";
import { Action, Query } from "../../src/frameworks/state";

const sql = "SELECT id, title FROM notes ORDER BY id";
type Note = { id: number; title: string };
const schema =
  "CREATE TABLE notes(id INTEGER PRIMARY KEY, title TEXT UNIQUE); CREATE TABLE audit(id INTEGER UNIQUE)";
const settings = { releases: [{ version: "1.0.0", migrationSQL: schema }] };

test("opening, interrupted setup, failure and replacement never retarget a waiting write", async () => {
  const name = "opening-" + crypto.randomUUID();
  const failed = new Connection(name, {
    releases: [{ version: "1.0.0", migrationSQL: "INVALID SQL" }],
  });
  const action = new Action(failed);
  const stop = action.subscribe(() => {});
  const dispose = failed.mount();
  await expect(action.exec("SELECT 1")).rejects.toThrow();
  expect(action.snapshot()).toMatchObject({
    loading: false,
    error: expect.any(Error),
  });
  stop();
  dispose();

  const interrupted = new Connection(name, settings);
  const close = interrupted.mount();
  const write = interrupted.exec("INSERT INTO notes VALUES(1,'wrong owner')");
  close();
  await expect(write).rejects.toThrow(/disposed/);

  const owner = new Connection(name + ".sqlite3", settings);
  owner.mount()();
  const end = owner.mount();
  const [a, b] = await Promise.all([owner.database(), owner.database()]);
  expect(a).toBe(b);
  expect(await owner.read(sql)).toEqual([]);
  end();
  const again = new Connection(name, settings);
  const unmount = again.mount();
  expect(await again.read(sql)).toEqual([]);
  unmount();
});

test("snapshot equal bindings, reject unsafe reads and retain the last list after a failed refresh", async () => {
  const connection = new Connection("reads-" + crypto.randomUUID(), settings);
  const read = vi.spyOn(connection, "read");
  const close = connection.mount();
  const notes = new Query<Note[]>(connection, false);
  const detail = new Query<Note | null>(connection, true);
  notes.set(sql);
  const select = "SELECT * FROM notes WHERE id=?";
  detail.set(select, [1]);
  const stop = notes.subscribe(() => {});
  const updates = vi.fn();
  const detach = detail.subscribe(updates);
  try {
    expect(notes.snapshot()).toEqual({
      data: undefined,
      loading: true,
      error: null,
    });
    await vi.waitFor(() => expect(detail.snapshot().data).toBeNull(), {
      timeout: 10000,
    });
    expect(notes.snapshot().data).toEqual([]);
    await connection.exec("INSERT INTO notes(title) VALUES ('one'),('two')");
    notes.set(sql);
    detail.set(select, [1]);
    expect(read).toHaveBeenCalledTimes(2);

    await connection.exec("ALTER TABLE notes RENAME TO hidden");
    await expect(notes.refresh()).rejects.toThrow();
    expect(notes.snapshot()).toEqual({
      data: [],
      error: expect.any(Error),
      loading: false,
    });
    await connection.exec("ALTER TABLE hidden RENAME TO notes");
    await Promise.all([notes.refresh(), notes.refresh()]);
    expect(notes.snapshot().data?.map((row) => row.title)).toEqual([
      "one",
      "two",
    ]);
    expect(notes.snapshot().error).toBeNull();
    expect(read).toHaveBeenCalledTimes(5);
    const previous = detail.refresh();
    detail.set(select, [2]);
    expect(detail.snapshot().data).toBeUndefined();
    await previous;
    expect(detail.snapshot().data).not.toEqual({ id: 1, title: "one" });
    await vi.waitFor(() => expect(detail.snapshot().data?.id).toBe(2));
    expect(read).toHaveBeenCalledTimes(7);

    for (const unsafe of [
      "DELETE FROM notes RETURNING id",
      "SELECT 1; DELETE FROM notes",
    ]) {
      notes.set(unsafe);
      await vi.waitFor(() =>
        expect(notes.snapshot().error).toBeInstanceOf(Error),
      );
      await expect(notes.refresh()).rejects.toThrow();
    }
    expect(await connection.read(sql)).toHaveLength(2);
    const pending = detail.refresh();
    detach();
    updates.mockClear();
    await pending;
    expect(updates).not.toHaveBeenCalled();
    await expect(detail.refresh()).rejects.toThrow(/active/);
  } finally {
    stop();
    detach();
    close();
  }
});

test("queued actions snapshot arguments, preserve order and isolate failures", async () => {
  const owner = new Connection("actions-" + crypto.randomUUID(), settings);
  const close = owner.mount();
  const add = new Action(owner);
  const save = new Action(owner);
  const stop = add.subscribe(() => {});
  const detach = save.subscribe(() => {});
  try {
    const bytes = new Uint8Array([255, 0, 1]);
    const value = {
      ":n": 9223372036854775807n,
      ":b": bytes,
      ":buffer": bytes.buffer,
    };
    const copy = bindings(value);
    expect(
      sameBindings(copy, {
        ":buffer": bytes.buffer,
        ":b": bytes,
        ":n": value[":n"],
      }),
    ).toBe(true);
    const pending = add.exec(
      "CREATE TABLE params AS SELECT :n n,:b b,:buffer buffer",
      value,
    );
    bytes.fill(9);
    expect(sameBindings(copy, value)).toBe(false);
    await pending;
    const binary = new Uint8Array([255, 0, 1]);
    expect(await owner.read("SELECT * FROM params")).toEqual([
      { n: value[":n"], b: binary, buffer: binary },
    ]);

    const args = ["O'Neil"];
    const insert = "INSERT INTO notes(title) VALUES (?)";
    const off = add.subscribe(() => {
      if (add.snapshot().loading) args[0] = "changed by synchronous listener";
    });
    const first = add.exec(insert, args);
    off();
    args[0] = "two";
    const second = add.exec(insert, args);
    expect(add.snapshot().loading).toBe(true);
    await first;
    expect(add.snapshot().loading).toBe(true);
    await second;
    expect(add.snapshot().loading).toBe(false);
    await expect(add.exec(insert, args)).rejects.toThrow();
    expect(add.snapshot().error).toBeInstanceOf(Error);
    expect(save.snapshot()).toEqual({ loading: false, error: null });
    expect((await owner.read<Note>(sql))[0].title).toBe("O'Neil");

    let selected = 1;
    const edit = (id: number, title: string) =>
      save.transaction(async (tx) => {
        await tx.exec("UPDATE notes SET title=:title WHERE id=:id", {
          ":id": id,
          ":title": title,
        });
        selected = 2;
        await tx.exec("INSERT INTO audit VALUES(?)", [id]);
        return id;
      });
    expect(await edit(selected, "edited")).toBe(1);
    expect(selected).toBe(2);
    await expect(edit(1, "rollback")).rejects.toThrow();
    expect(await owner.read(sql)).toEqual([
      { id: 1, title: "edited" },
      { id: 2, title: "two" },
    ]);
    expect(await owner.read("SELECT * FROM audit")).toEqual([{ id: 1 }]);
    await add.exec(insert, ["third"]);
    expect(add.snapshot().error).toBeNull();
    expect(save.snapshot().error).toBeInstanceOf(Error);
    await edit(2, "new title");
    expect(save.snapshot().error).toBeNull();
  } finally {
    stop();
    detach();
    close();
  }
});

test("typed bindings from an iframe are captured before queued writes", async () => {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const owner = new Connection("frame-" + crypto.randomUUID());
  const close = owner.mount();
  try {
    const foreign = frame.contentWindow as Window & typeof globalThis;
    const bytes = new foreign.Uint8Array([1, 2, 3]);
    const values = [bytes.subarray(1), bytes.buffer];
    const captured = bindings(values);
    expect(sameBindings(captured, values)).toBe(true);
    const write = owner.exec(
      "CREATE TABLE blobs AS SELECT ? part, ? whole",
      values,
    );
    bytes.fill(9);
    await write;
    expect(
      await owner.read("SELECT hex(part) part, hex(whole) whole FROM blobs"),
    ).toEqual([{ part: "0203", whole: "010203" }]);
    expect(sameBindings(captured, values)).toBe(false);
  } finally {
    close();
    frame.remove();
  }
});

test("a throwing subscriber cannot turn a committed write into a rejection", async () => {
  const owner = new Connection("listener-" + crypto.randomUUID(), settings);
  const close = owner.mount();
  const save = new Action(owner);
  const failed = new Error("broken listener");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const unsubscribe = save.subscribe(() => {
    if (save.snapshot().loading) throw failed;
  });
  const states: boolean[] = [];
  const other = save.subscribe(() => states.push(save.snapshot().loading));
  try {
    await vi.waitFor(() => expect(save.snapshot().loading).toBe(false), {
      timeout: 10000,
    });
    states.length = 0;
    const result = await save.exec("INSERT INTO notes(title) VALUES(?)", [
      "once",
    ]);
    expect(Number(result.changes)).toBe(1);
    expect(await owner.read(sql)).toEqual([{ id: 1, title: "once" }]);
    expect(states).toEqual([true, false]);
    expect(save.snapshot()).toEqual({ loading: false, error: null });
    expect(log).toHaveBeenCalledWith(expect.any(String), failed);
  } finally {
    log.mockRestore();
    unsubscribe();
    other();
    close();
  }
});
