import {
  createElement as h,
  StrictMode,
  useState,
  useRef,
  type ComponentType,
  type ReactNode,
} from "react";
import * as React from "react";
import { createRoot } from "react-dom/client";
import {
  SqlProvider,
  useDb,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/react";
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

function Child({ remove }: { remove: () => void }) {
  child(useQuery(probe).refresh, remove);
  return null;
}
function Editor() {
  const db = useDb();
  const [show, setShow] = useState(true);
  const [id, select] = useState(1);
  const { rows, loading, error, refresh } = useQuery<Note>(list);
  const { row, error: rowError } = useFirst<Note>(detail, { ":id": id });
  const denied = useQuery(unsafe);
  const add = useExec<string>(insert);
  const addDraft = useExec((params: string[]) => ({ sql: insert, params }));
  const exec = useRef(add);
  if (exec.current !== add) throw new Error("exec changed with unchanged SQL");
  const save = useTransaction();
  connect(() => ({
    sqlite: db.sqlite,
    dbLoading: db.loading,
    dbError: db.error,
    selectedId: id,
    rows,
    row,
    rowError,
    loading,
    error,
    refresh,
    select,
    denied: denied.error,
    unsafeRefresh: denied.refresh,
    add,
    addDraft,
    save: save.transaction,
    saveLoading: save.loading,
    saveError: save.error,
  }));
  return h(
    "p",
    null,
    show && h(Child, { remove: () => setShow(false) }),
    rows?.map((n) => n.title).join(", "),
  );
}
exercise(() => {
  const root = createRoot(document.querySelector("main")!);
  const app = missing
    ? h(Editor)
    : h(StrictMode, null, h(SqlProvider, { db: name, releases }, h(Editor)));
  if ("Activity" in React) {
    const Activity = React.Activity as ComponentType<{
      mode: "visible" | "hidden";
      children?: ReactNode;
    }>;
    const render = (mode: "visible" | "hidden") =>
      root.render(h(Activity, { mode }, app));
    render("visible");
    if (sessionStorage.getItem("saved")) {
      window.toggleNotes = (visible) => render(visible ? "visible" : "hidden");
    }
  } else root.render(app);
  return () => root.unmount();
});
