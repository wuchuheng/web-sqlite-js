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
  const [show, setShow] = useState(true);
  const [id, select] = useState(1);
  const { rows, loading, error, refresh } = useQuery<Note>(list);
  const { row } = useFirst<Note>(detail, { ":id": id });
  const denied = useQuery(unsafe);
  const add = useExec(insert);
  const exec = useRef(add.exec);
  if (exec.current !== add.exec)
    throw new Error("exec changed with unchanged SQL");
  const save = useTransaction();
  connect(() => ({
    selectedId: id,
    rows,
    row,
    loading,
    error,
    refresh,
    select,
    denied: denied.error,
    unsafeRefresh: denied.refresh,
    add: add.exec,
    addError: add.error,
    save: save.transaction,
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
