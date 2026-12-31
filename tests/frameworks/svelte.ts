import { mount, unmount } from "svelte";
import { get, writable } from "svelte/store";
import {
  provideSql,
  useDb,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/svelte";
import {
  connect,
  child,
  probe,
  missing,
  exercise,
  type Note,
  list,
  detail,
  insert,
  buildInsert,
  name,
  releases,
  unsafe,
} from "./notes.js";
import App from "./App.svelte";

export const show = writable(true);
export function observeChild() {
  child(useQuery(probe).refresh, () => show.set(false));
}
export function setup() {
  if (!missing) provideSql(name, { releases });
  const db = useDb();
  const args = writable({ ":id": 1 });
  const notes = useQuery<Note>(list);
  const selected = useFirst<Note>(detail, args);
  const denied = useQuery(unsafe);
  const add = useExec<string>(insert);
  const addDraft = useExec(buildInsert);
  const save = useTransaction();
  connect(() => ({
    sqlite: get(db).sqlite,
    dbLoading: get(db).loading,
    dbError: get(db).error,
    selectedId: get(args)[":id"],
    ...get(notes),
    row: get(selected).row,
    rowError: get(selected).error,
    refresh: notes.refresh,
    select: (id) => args.set({ ":id": id }),
    denied: get(denied).error,
    unsafeRefresh: denied.refresh,
    add,
    addDraft,
    async save(fn) {
      // A broken subscriber must not stop Svelte's notification queue.
      const off = save.subscribe(({ loading }) => {
        if (loading) throw new Error("broken Svelte subscriber");
      });
      const states: boolean[] = [];
      const stop = save.subscribe(({ loading }) => states.push(loading));
      try {
        const result = await save.transaction(fn);
        if (states.join() !== "false,true,false")
          throw new Error("missing updates: " + states.join());
        return result;
      } finally {
        off();
        stop();
      }
    },
    saveLoading: get(save).loading,
    saveError: get(save).error,
  }));
  return notes;
}
exercise(() => {
  const app = mount(App, { target: document.querySelector("main")! });
  return () => unmount(app);
});
