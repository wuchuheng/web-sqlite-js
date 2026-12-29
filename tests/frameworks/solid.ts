import { createComponent, createSignal, createRoot, onCleanup } from "solid-js";
import { render } from "solid-js/web";
import {
  SqlProvider,
  useDb,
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
  buildInsert,
  name,
  releases,
  unsafe,
} from "./notes.js";

function Editor() {
  const db = useDb();
  const [id, select] = createSignal(1);
  const { rows, loading, error, refresh } = useQuery<Note>(list);
  const { row, error: rowError } = useFirst<Note>(detail, () => ({
    ":id": id(),
  }));
  const denied = useQuery(unsafe);
  const add = useExec<string>(insert);
  const addDraft = useExec(buildInsert);
  const save = useTransaction();
  connect(() => ({
    sqlite: db.sqlite(),
    dbLoading: db.loading(),
    dbError: db.error(),
    selectedId: id(),
    rows: rows(),
    row: row(),
    rowError: rowError(),
    loading: loading(),
    error: error(),
    refresh,
    select,
    denied: denied.error(),
    unsafeRefresh: denied.refresh,
    add,
    addDraft,
    save: save.transaction,
    saveLoading: save.loading(),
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
