import { createComponent, createSignal, createRoot, onCleanup } from "solid-js";
import { render } from "solid-js/web";
import {
  SqlProvider,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/solid";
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

function Editor() {
  const [id, select] = createSignal(1);
  const { rows, loading, error, refresh } = useQuery<Note>(list);
  const { row } = useFirst<Note>(detail, () => ({ ":id": id() }));
  const denied = useQuery(unsafe);
  const add = useExec(insert);
  const save = useTransaction();
  connect(() => ({
    selectedId: id(),
    rows: rows(),
    row: row(),
    loading: loading(),
    error: error(),
    refresh,
    select,
    denied: denied.error(),
    unsafeRefresh: denied.refresh,
    add: add.exec,
    addError: add.error(),
    save: save.transaction,
    saveError: save.error(),
  }));
  const dispose = createRoot((stop) => {
    child(useQuery(probe).refresh, stop);
    return stop;
  });
  onCleanup(dispose);
  return null;
}
exercise(() =>
  render(
    () =>
      missing
        ? createComponent(Editor, {})
        : createComponent(SqlProvider, {
            db: name,
            releases,
            get children() {
              return createComponent(Editor, {});
            },
          }),
    document.querySelector("main")!,
  ),
);
