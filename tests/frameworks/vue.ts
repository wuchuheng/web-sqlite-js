import { createApp, h, reactive, ref } from "vue";
import {
  createSql,
  useDb,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/vue";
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

exercise(
  () => {
    const app = createApp({
      setup() {
        const db = useDb();
        const notes = useQuery<Note>(list);
        const show = ref(true);
        const Child = {
          setup() {
            child(useQuery(probe).refresh, () => (show.value = false));
            return () => null;
          },
        };
        const Editor = {
          setup() {
            const id = ref(1);
            const selected = useFirst<Note>(detail, () =>
              reactive({ ":id": id.value }),
            );
            const denied = useQuery(unsafe, reactive([]));
            const add = useExec<string>(() => insert);
            const draft = ref<string[]>([]);
            const saveDraft = useExec(() => buildInsert(draft.value));
            const save = useTransaction();
            connect(() => ({
              sqlite: db.sqlite,
              dbLoading: db.loading,
              dbError: db.error,
              selectedId: id.value,
              rows: notes.rows,
              row: selected.row,
              rowError: selected.error,
              loading: notes.loading,
              error: notes.error,
              refresh: notes.refresh,
              select: (value) => (id.value = value),
              denied: denied.error,
              unsafeRefresh: denied.refresh,
              add,
              addDraft(values) {
                draft.value = values;
                return saveDraft();
              },
              save: save.transaction,
              saveLoading: save.loading,
              saveError: save.error,
            }));
            return () => h("p", notes.rows?.map((n) => n.title).join(", "));
          },
        };
        return () => [h(Editor), show.value && h(Child)];
      },
    });
    if (!missing) app.use(createSql(name, { releases }));
    app.mount("main");
    return () => app.unmount();
  },
  (value) => reactive(value) as typeof value,
);
