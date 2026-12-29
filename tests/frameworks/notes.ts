import type openDB from "web-sqlite-js";

declare global {
  interface Window {
    toggleNotes?: (visible: boolean) => void;
  }
}

type DB = Awaited<ReturnType<typeof openDB>>;
export type Note = { id: number; title: string };
export const list = "SELECT id, title FROM notes ORDER BY id";
export const detail = "SELECT id, title FROM notes WHERE id = :id";
export const insert = "INSERT INTO notes(title) VALUES(?)";
export function buildInsert(params: string[]) {
  return { sql: insert, params };
}
export let unsafe = "INSERT INTO notes(title) VALUES('unsafe') RETURNING id";
export const missing = location.search === "?missing";
export const probe = "SELECT 42";
let removeChild: () => void;
let childRefresh: () => Promise<void>;
export function child(refresh: () => Promise<void>, remove: () => void) {
  childRefresh = refresh;
  removeChild = remove;
}
export let name = "notes";
export const releases = [
  {
    version: "1.0.0",
    migrationSQL:
      "CREATE TABLE notes(id INTEGER PRIMARY KEY, title TEXT UNIQUE); CREATE TABLE audit(note INTEGER UNIQUE)",
  },
];

type View = {
  sqlite: DB | undefined;
  dbLoading: boolean;
  dbError: Error | null;
  selectedId: number;
  rows: Note[] | undefined;
  row: Note | null | undefined;
  rowError: Error | null;
  loading: boolean;
  error: Error | null;
  denied: Error | null;
  saveLoading?: boolean;
  saveError?: Error | null;
  refresh: () => Promise<void>;
  unsafeRefresh: () => Promise<void>;
  add: (title: string) => ReturnType<DB["exec"]>;
  addDraft: (params: string[]) => ReturnType<DB["exec"]>;
  save: DB["transaction"];
  select: (id: number) => void;
};

// Read a fresh snapshot after the framework has processed its own updates.
export let view: () => View;
export function connect(current: () => View) {
  view = current;
}
const requests: string[] = [];
let opened = 0;
let held: { target: string; release?: () => void } | undefined;

// Hold one real Worker request so the lifecycle races do not depend on CPU speed.
async function pauseNext(target: string) {
  const request: NonNullable<typeof held> = { target };
  held = request;
  await until(() => request.release, "no dispatch for " + target);
  return request.release!;
}
Worker.prototype.postMessage = new Proxy(Worker.prototype.postMessage, {
  apply(send, worker, args) {
    const [message] = args;
    if (message.event === "open" && message.payload.target === "meta") opened++;
    if (message.event === "read-only" || message.payload?.sql === insert)
      requests.push(message.payload.sql);
    if (held && held.target === (message.payload?.sql ?? message.event)) {
      held.release = () => Reflect.apply(send, worker, args);
      held = undefined;
      return;
    }
    return Reflect.apply(send, worker, args);
  },
});
const count = (sql: string) => requests.filter((text) => text === sql).length;
const tick = () => new Promise((resolve) => setTimeout(resolve, 10));
async function until(check: () => unknown, description: string) {
  for (let i = 0; i < 600; i++) {
    if (check()) return;
    await tick();
  }
  throw new Error(
    description +
      " " +
      JSON.stringify(view?.()) +
      " " +
      JSON.stringify(requests),
  );
}
function assert(ok: unknown, reason: string) {
  if (!ok) throw new Error(reason + " " + JSON.stringify(requests));
}
async function rejects(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected rejection");
}
type Dispose = () => void | Promise<void>;
export type Mount = () => Dispose | Promise<Dispose>;

async function run(mount: Mount, reactive = <T extends object>(arg: T) => arg) {
  if (missing) {
    window.addEventListener(
      "error",
      (event) => (document.title = event.message),
    );
    await mount();
    await until(() => document.title, "missing setup was accepted");
    return document.title;
  }
  const marker = location.search.slice(1);
  if (sessionStorage.getItem("saved")) {
    const dispose = await mount();
    await until(
      () => view?.().rows?.[0]?.title === marker,
      "reload lost the user's note",
    );
    assert(view().rows?.length === 2 && count(insert) === 0, "repeated insert");
    if (window.toggleNotes) {
      window.toggleNotes(false);
      await until(() => !window.sqlite?.[name], "activity hide");
      window.toggleNotes(true);
      await until(
        () =>
          count(list) === 2 &&
          !view().loading &&
          !view().error &&
          view().rows?.[0]?.title === marker,
        "activity restore",
      );
    }
    await dispose();
    return "reload ok";
  }
  const schema = releases[0].migrationSQL;
  releases[0].migrationSQL = "INVALID MIGRATION";
  const invalid = pauseNext("open");
  const failed = await mount();
  const resume = await invalid;
  await until(() => !!view, "missing consumer");
  assert(
    view().dbLoading &&
      !view().dbError &&
      view().sqlite === undefined &&
      view().loading &&
      view().rows === undefined &&
      view().row === undefined &&
      !view().saveLoading &&
      !view().saveError,
    "initial state",
  );
  const pendingAdd = rejects(view().add("never"));
  resume();
  const failure = await pendingAdd;
  await until(
    () =>
      !view().dbLoading &&
      view().dbError &&
      !view().loading &&
      view().error &&
      view().rowError,
    "opening failure",
  );
  assert(
    view().sqlite === undefined &&
      failure === view().dbError &&
      view().error === failure &&
      view().rowError === failure &&
      !view().saveLoading &&
      !view().saveError,
    "connection failure must reach attempted operations only",
  );
  assert(
    (await rejects(view().add("never"))) === failure &&
      (await rejects(view().refresh())) === failure &&
      (await rejects(view().save(async () => 1))) === failure,
    "calls after opening failed must reject with the original error",
  );
  if ("saveError" in view())
    await until(
      () => view().saveError === failure && !view().saveLoading,
      "transaction lost opening error",
    );
  await failed();
  releases[0].migrationSQL = schema;
  name = "interrupted";
  const opening = pauseNext("open");
  const cancel = await mount();
  const release = await opening;
  const cancelled = rejects(view().add("wrong database"));
  await cancel();
  name = "notes";
  release();
  await cancelled;
  assert(count(insert) === 0, "write sent after disposal");

  // Each new component reads its own SQL once on mount, then once on refresh.
  const returning = unsafe;
  for (unsafe of [
    "SELECT 1; DELETE FROM notes",
    "SELECT 1; SELECT 2",
    "PRAGMA query_only=OFF",
    "ATTACH ':memory:' AS aux",
    "BEGIN",
    "SELECT 1\0; SELECT 2",
  ]) {
    const previous = view;
    const unmount = await mount();
    await until(
      () => view !== previous && view().denied && view().rows?.length === 0,
      "read accepted " + unsafe,
    );
    await rejects(view().unsafeRefresh());
    assert(count(unsafe) === 2, "unsafe statement dispatches");
    await unmount();
    await until(() => !window.sqlite?.[name], "read guard leaked connection");
  }
  unsafe = returning;
  requests.length = 0;
  opened = 0;
  const previous = view;
  const start = pauseNext("open");
  const dispose = await mount();
  const ready = await start;
  await until(() => view !== previous && view().dbLoading, "opening consumer");
  // A submit handler can retain an inline builder across React rerenders.
  const submitDraft = view().addDraft;
  ready();
  await until(
    () => view().row === null && view().rows?.length === 0 && view().denied,
    "empty results and read guard",
  );
  await rejects(view().unsafeRefresh());
  assert(
    opened === 1 && count(unsafe) === 2,
    "owner opened more than once or skipped a read",
  );
  await until(() => count(probe) === 1, "child did not share setup");
  removeChild();
  await tick();
  await rejects(childRefresh());
  const db = window.sqlite![name]!;
  assert(
    view().sqlite === db && !view().dbLoading && !view().dbError,
    "the component must see the provider's connection",
  );
  assert(
    typeof view().add === "function" &&
      ["exec", "loading", "error", "subscribe"].every(
        (key) => !(key in view().add),
      ),
    "writes must be plain callable actions",
  );
  const values = ["O'Neil"];
  const first = submitDraft(reactive(values));
  values[0] = "mutated";
  await first;
  assert(
    count(insert) === 1 && count(list) === 1 && count(detail) === 1,
    "implicit read or write",
  );
  await db.exec("ALTER TABLE notes RENAME TO hidden");
  await rejects(view().refresh());
  await until(
    () => view().error && !view().loading && view().rows?.length === 0,
    "refresh failure",
  );
  await db.exec("ALTER TABLE hidden RENAME TO notes");
  await view().refresh();
  await until(
    () => view().rows?.[0]?.title === "O'Neil" && !view().error,
    "retry read",
  );
  assert(
    count(list) === 3 && count(detail) === 1 && count(insert) === 1,
    "retry duplicated work",
  );
  await rejects(view().add("O'Neil"));
  assert(
    !view().dbError &&
      !view().error &&
      !view().saveError &&
      view().sqlite === db,
    "duplicate insert changed unrelated state",
  );
  assert(Number((await view().add("second")).changes) === 1, "action recovery");
  view().select(2);
  await until(() => view().row?.id === 2, "detail binding");
  const slow = pauseNext(detail);
  view().select(1);
  const sendFirst = await slow;
  const latest = pauseNext(detail);
  view().select(2);
  await until(
    () => view().selectedId === 2 && view().row === undefined,
    "detail did not reset",
  );
  sendFirst();
  const sendSecond = await latest;
  await tick();
  assert(
    view().row === undefined,
    "obsolete detail replaced the current request",
  );
  sendSecond();
  await until(() => view().row?.id === 2, "latest detail");
  view().select(2);
  await tick();
  assert(count(detail) === 4, "equal bindings caused an extra read");
  view().select(1);
  await until(() => view().row?.id === 1, "return to first");
  const bytes = new Uint8Array([0, 255]);
  await view().save(async (tx) => {
    const [data] = await tx.query<{ n: bigint; bytes: Uint8Array }>(
      "SELECT :n n, :bytes bytes",
      reactive({ ":n": 9223372036854775807n, ":bytes": bytes }),
    );
    assert(
      data.n === 9223372036854775807n && data.bytes[1] === 255,
      "typed transaction bindings",
    );
  });
  const edit = (id: number, title: string) =>
    view().save(async (tx) => {
      await tx.exec(
        "UPDATE notes SET title=:title WHERE id=:id",
        reactive({ ":title": title, ":id": id }),
      );
      view().select(2);
      await tx.exec("INSERT INTO audit VALUES(?)", reactive([id]));
      return id;
    });
  assert((await edit(1, marker)) === 1, "commit result");
  await until(() => view().row?.id === 2, "selection during transaction");
  const rollback = await rejects(edit(1, "rolled back"));
  if ("saveError" in view())
    await until(
      () => view().saveError === rollback && !view().saveLoading,
      "rollback error",
    );
  assert(
    !view().dbError &&
      !view().error &&
      !view().rowError &&
      view().sqlite === db,
    "rollback changed unrelated state",
  );
  await view().refresh();
  await until(() => view?.().rows?.[0]?.title === marker, "update or rollback");
  assert(
    (await db.query<{ note: number }>("SELECT note FROM audit"))[0]?.note === 1,
    "audit target",
  );
  assert(
    count(list) === 4 && count(detail) === 6 && count(insert) === 3,
    "unexpected dispatch count",
  );
  await db.exec("UPDATE notes SET title='late' WHERE id=2");
  const finalRead = pauseNext(list);
  const pending = view().refresh();
  const send = await finalRead;
  await dispose();
  send();
  await pending;
  assert(
    view().rows?.[1].title === "second",
    "disposed view received a late result",
  );
  await until(() => !window.sqlite?.[name], "unmount did not close");
  await rejects(view().refresh());
  await rejects(submitDraft(["after unmount"]));
  assert(count(insert) === 3, "disposed action sent a write");
  sessionStorage.setItem("saved", marker);
  return "save ok";
}

export function exercise(
  mount: Mount,
  reactive?: <T extends object>(arg: T) => T,
) {
  void run(mount, reactive).then(
    (result) => (document.title = result),
    (error) => (document.title = "failed " + error.stack),
  );
}
