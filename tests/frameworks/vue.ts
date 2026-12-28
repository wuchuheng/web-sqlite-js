import { createApp, h, reactive, ref } from "vue";
import {
  createSql,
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
  name,
  releases,
  unsafe,
} from "./notes.js";

exercise(
  () => {
    const app = createApp({
      setup() {
        const { rows, loading, error, refresh } = useQuery<Note>(list);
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
            const { row } = useFirst<Note>(detail, () =>
              reactive({ ":id": id.value }),
            );
            const denied = useQuery(unsafe, reactive([]));
            const add = useExec(insert);
            const save = useTransaction();
            connect(() => ({
              selectedId: id.value,
              rows: rows.value,
              row: row.value,
              loading: loading.value,
              error: error.value,
              refresh,
              select: (value) => (id.value = value),
              denied: denied.error.value,
              unsafeRefresh: denied.refresh,
              add: add.exec,
              addError: add.error.value,
              save: save.transaction,
              saveError: save.error.value,
            }));
            return () => h("p", rows.value?.map((n) => n.title).join(", "));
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
