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
    add: add.exec,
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
