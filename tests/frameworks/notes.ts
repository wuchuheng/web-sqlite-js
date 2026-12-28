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
export const unsafe = "INSERT INTO notes(title) VALUES('unsafe') RETURNING id";
export const missing = location.search === "?missing";
export const probe = "SELECT 42";
let removeChild: () => void;
let childRefresh: () => Promise<void>;
export function child(refresh: () => Promise<void>, remove: () => void) {
  childRefresh = refresh;
  removeChild = remove;
}
export const name = "notes";
export const releases = [
  {
    version: "1.0.0",
    migrationSQL:
      "CREATE TABLE notes(id INTEGER PRIMARY KEY, title TEXT UNIQUE); CREATE TABLE audit(note INTEGER UNIQUE)",
  },
];

type View = {
  rows: Note[] | undefined;
  row: Note | null | undefined;
  loading: boolean;
  error: Error | null;
  denied: Error | null;
  addError: Error | null;
  saveError: Error | null;
  refresh: () => Promise<void>;
  unsafeRefresh: () => Promise<void>;
  add: (params: string[]) => ReturnType<DB["exec"]>;
  save: DB["transaction"];
  select: (id: number) => void;
};

// Read a fresh snapshot after the framework has processed its own updates.
export let view: () => View;
export function connect(current: () => View) {
  view = current;
}
const requests: string[] = [];
Worker.prototype.postMessage = new Proxy(Worker.prototype.postMessage, {
  apply(send, worker, args) {
    const [message] = args;
    if (message.event === "read-only" || message.payload?.sql === insert)
      requests.push(message.payload.sql);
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
  } catch {
    return;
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
  const failed = await mount();
  await until(() => !!view, "missing consumer");
  assert(
    view().loading && view().rows === undefined && view().row === undefined,
    "initial state",
  );
  await rejects(view().add(["never"]));
  await until(() => !view().loading && view().error, "opening failure");
  await failed();
  releases[0].migrationSQL = schema;
  const dispose = await mount();
  await until(
    () => view().row === null && view().rows?.length === 0 && view().denied,
    "empty results and read guard",
  );
  await rejects(view().unsafeRefresh());
  await until(() => count(probe) === 1, "child did not share setup");
  removeChild();
  await tick();
  await rejects(childRefresh());
  const db = window.sqlite![name]!;
  const values = ["O'Neil"];
  const first = view().add(reactive(values));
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
  await rejects(view().add(["O'Neil"]));
  await until(
    () => view().addError && !view().saveError,
    "independent action errors",
  );
  await view().add(["second"]);
  await until(() => !view().addError, "action recovery");
  view().select(2);
  await until(() => view().row?.id === 2, "detail binding");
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
  await rejects(edit(1, "rolled back"));
  await until(() => view().saveError && !view().addError, "rollback error");
  await view().refresh();
  await until(() => view?.().rows?.[0]?.title === marker, "update or rollback");
  assert(
    (await db.query<{ note: number }>("SELECT note FROM audit"))[0]?.note === 1,
    "audit target",
  );
  assert(
    count(list) === 4 && count(detail) === 4 && count(insert) === 3,
    "unexpected dispatch count",
  );
  const pending = view().refresh();
  await dispose();
  await Promise.allSettled([pending]);
  await until(() => !window.sqlite?.[name], "unmount did not close");
  await rejects(view().refresh());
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
