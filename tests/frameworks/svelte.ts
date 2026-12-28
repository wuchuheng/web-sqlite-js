import { mount, unmount } from "svelte";
import { get, writable } from "svelte/store";
import {
  provideSql,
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
  const args = writable({ ":id": 1 });
  const notes = useQuery<Note>(list);
  const selected = useFirst<Note>(detail, args);
  const denied = useQuery(unsafe);
  const add = useExec(insert);
  const save = useTransaction();
  connect(() => ({
    selectedId: get(args)[":id"],
    ...get(notes),
    row: get(selected).row,
    refresh: notes.refresh,
    select: (id) => args.set({ ":id": id }),
    denied: get(denied).error,
    unsafeRefresh: denied.refresh,
    async add(params) {
      if (get(add).loading) return add.exec(params);
      // A broken subscriber must not stop Svelte's notification queue.
      const off = add.subscribe(({ loading }) => {
        if (loading) throw new Error("broken Svelte subscriber");
      });
      const states: boolean[] = [];
      const stop = add.subscribe(({ loading }) => states.push(loading));
      try {
        const result = await add.exec(params);
        if (states.join() !== "false,true,false")
          throw new Error("missing updates: " + states.join());
        return result;
      } finally {
        off();
        stop();
      }
    },
    addError: get(add).error,
    save: save.transaction,
    saveError: get(save).error,
  }));
  return notes;
}
exercise(() => {
  const app = mount(App, { target: document.querySelector("main")! });
  return () => unmount(app);
});
