# Web SQLite developer adoption charter

**Planning baseline** — 2026-12-28, revision `43711b9`. The documentation scope and the [Phase 1 framework contract](#framework-integrations) are agreed directions. Routes and delivery order within a priority remain proposals. The [29 December release review](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#release-decision) records the published beta and production site.

Use the [milestone plan](DEVELOPER_ADOPTION_MILESTONES.md) for dependencies, estimates, acceptance evidence and release decisions. Its [design principles](MILESTONE_DESIGN_PRINCIPLES.md) explain how to prepare a review.

**Outcome** — A developer can decide whether Web SQLite fits an app, try a real database, build a feature in their framework and verify what happens to their data after a reload or upgrade.

Continue the [documentation experience charter](DOCUMENTATION_EXPERIENCE_CHARTER.md). Keep the hand-drawn homepage, interactive Playground, three-step Quick Start, standalone JavaScript entry and official SQLite WASM. Preserve the difference between browser-local persistence, a portable snapshot and a complete application backup.

## Delivery order

| Priority | Agreed work                                                                      | Evidence for completion                                                                                         |
| -------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| P0       | Verify releases and shorten the README                                           | A new consumer can install the documented package, run the first example and read a previously saved row.       |
| P0       | Explain product fit and improve API navigation                                   | Readers can choose a storage approach, find a method directly and follow existing bookmarks.                    |
| P0       | Launch Blog, Tutorials and Frameworks with illustrated content                   | Readers can reproduce each result from the public article and example. Record publication and usage separately. |
| P1       | Share one connection and refresh queries explicitly                              | A save updates only the views the app refreshes. Verify connection cleanup and persistence after reload.        |
| P1       | Design safe import and recovery, benchmark batch writes                          | A rejected import preserves existing data. A reproducible comparison determines whether to add a batch API.     |
| P1       | Add a Vite plugin and Drizzle and Kysely integrations                            | Each supported integration works in a clean consumer from the shipped package.                                  |
| P2       | Evaluate table-aware and cross-tab refresh and storage without isolation headers | Demonstrate the benefit, failure modes and compatibility costs before committing to a public contract.          |

Start with the README, selection guide and reload article. The first application tutorial can use the existing core API. Import, batching and integration work can proceed independently. A proposed API must ship before a public tutorial relies on it.

## P0 · First visit and first working example

1. **Release consistency.** Follow the [release guide](../agent-docs/06-implementation/04-release-and-rollback.md). Check the archive's README, types and executable example against the release commit. Verify the npm tag and CDN import before updating the site's pinned dependency, lockfile, CDN sample, examples and [llms.txt](../vitepress-docs/public/llms.txt). Check the deployed Playground's library version separately. Keep package, SQLite engine and schema versions distinct.
2. **README.** Lead with the browser use case, a live practice link and a short complete example before the feature list. Show `openDB`, a bound write, `query`, expected rows and cleanup. Put HTTPS or localhost and the isolation requirements beside it. Keep upgrade warnings visible to upgrading users. Link detailed setup, DevTools and maintainer deployment instructions to their own guides.
3. **Why Web SQLite?** Link from the README and homepage. Help readers choose among IndexedDB, SQL.js, SQLite WASM, SQLocal and Web SQLite. Compare storage lifetime, Worker setup, hosting requirements, migrations, debugging, export and recovery. Include cases where another choice fits better. Date comparisons and link supporting evidence. For size claims, report the tested versions, actual requests and compressed transfer separately from raw bytes.
4. **Homepage and reference.** Below the demo, link single-file delivery, persistent storage, the simple API, transactions, migrations and Chrome DevTools to working examples. Reuse existing explanations. Give each public method a dedicated page with signatures, results, errors and runnable context. Retain [the method index](../vitepress-docs/api.md), existing `/api#…` destinations and the published missing-headers link. Keep one authoritative example per behavior.

## Site sections

Use **Tutorials** for guided projects that build a complete app. Keep [Examples](../vitepress-docs/examples.md) as the index for short, independent recipes. Preserve Guide, API Reference, Examples and DevTools alongside the three new destinations.

| Section                    | Purpose                                                               | First deliverable                                                                                                                       | Illustration and proof                                                                                                                 |
| -------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Blog · `/blog`             | Show how to build a browser app or test a specific engineering claim. | _Did SQLite Really Save That Row?_ Show how startup inserts can mask lost data.                                                         | Diagram the write and read paths. Reload without repeating the write and independently check the downloaded file's rows and integrity. |
| Tutorials · `/tutorials`   | Guide the reader from an empty project to a working application.      | Build a notes app. Create a note, mark it complete, reload, filter and export. Follow with a to-do app and database backup.             | Show the finished app and diagram the click, commit, refresh and reload. Verify the user's own note survives.                          |
| Frameworks · `/frameworks` | Teach setup, shared access, queries and cleanup in each environment.  | Start with the same notes feature in React and Vue 3. Link each guide to its Quick Start configuration, notes article and app tutorial. | Diagram who opens the connection and which views the app refreshes after a save. Include the plain JavaScript equivalent.              |

Each tutorial lists prerequisites, the files to create, runnable steps, expected results, a failure to diagnose and a safe way to start again. Link to shared storage and SQL guidance. Explain what offline use requires beyond keeping a database in OPFS. Reserve restore instructions for a tested import path.

### Blog series by environment

Publish one self-contained [notes app article](../vitepress-docs/blog/index.md) for each of React, Vue 3, Angular, SolidJS, Svelte, Next.js, Nuxt and plain HTML via CDN. Name the framework, app and `web-sqlite-js` in the title. Use one working app and its complete source throughout each article.

- **Run the app.** Show the entry files, required headers and how the browser opens SQLite. Follow one note through a bound write, a list refresh and a reload without another insert. Explain how the framework updates the view and closes the connection.
- **Organize notes by notebook.** Draw the relationship between `notes.notebook_id` and `notebooks.id`. Show two notes under one name. Save the notebook and note in one transaction and verify that a failed second insert leaves no new notebook.
- **Native JavaScript.** Provide [one HTML file](../vitepress-docs/public/labs/cdn-books.html) with a versioned ES module import from jsDelivr and ordinary DOM handlers. Keep it usable without npm, a bundler or a framework. Serve over HTTPS or localhost with both isolation headers. Keep the vanilla Vite setup available separately.

The reload experiment and other engineering articles are separate. Follow-up topics include Worker communication, IndexedDB selection, measuring a single-file WASM build, inspecting slow queries in DevTools and recovering from failed schema upgrades.

### Illustration and site checks

- Include an explanatory visual in every new post and tutorial. Reuse an accurate diagram or draw the relevant flow in [D2](../vitepress-docs/diagrams). Check in the matching SVG under `vitepress-docs/public/diagrams/`. Use real screenshots with sample data for observable UI results. Include useful alt text and explain the takeaway in the article.
- Follow the [existing renderer](../vitepress-docs/scripts/render-diagrams.ts). D2 v0.11.0 regenerates SVGs. A build without that version only checks that the files exist. Use lowercase, hyphenated names and a matching `-mobile` variant when labels become hard to read. Check both themes, phone and desktop widths, zoom and keyboard dismissal.
- Use VitePress Markdown, [navigation and local search](../vitepress-docs/.vitepress/config.ts) and [page metadata](../vitepress-docs/.vitepress/seo.ts). Verify titles, descriptions, canonical URLs, sitemap entries, search results and direct reloads of article and legacy URLs. Update the hand-maintained documentation links.
- Register complete JavaScript examples explicitly in [check-examples.ts](../vitepress-docs/scripts/check-examples.ts). Use separate tutorial databases. For persistence, reload the same origin and browser profile without writing the test row again. Verify snapshot contents independently. Use [check-site.ts](../vitepress-docs/scripts/check-site.ts) for navigation and browser behavior. Run `npm run docs:build` and `npm run docs:check`.

### Publication and feedback

For self-published tutorials, publish the original on the project site and point syndicated copies such as DEV back to its canonical URL. For an outlet requiring unpublished work, pitch the outline first. Share a working, sign-up-free demo for Show HN. Disclose project affiliation and follow each channel's authorship rules. Check external links and examples before promotion.

Record the article URL, date, tested package and browser, referral traffic where available, questions from readers and evidence of use in external projects. Compare non-release weeks and track public dependents separately. npm downloads include indirect installs. Retain the [first-time user tasks](DOCUMENTATION_EXPERIENCE_CHARTER.md#what-success-looks-like) as usability checks. Report unmeasured outcomes explicitly.

## Framework integrations

This section describes the library in this checkout. The [released examples](DOCUMENTATION_LIVE_EXAMPLES_REVIEW_2026-12-29.md) use the public package. For the breaking changes to Vue results and callable writes, see [migration](#migration-and-acceptance).

One provider owns the connection. `useDb()` lets a component tell the difference between a database that is still opening and a query that is refreshing. When opening finishes, `sqlite` holds the shared database or `error` holds the failure. The provider closes the database.

### Four database operations

| Operation         | React Hooks and Vue composables                              | Angular service              | Result                                    |
| ----------------- | ------------------------------------------------------------ | ---------------------------- | ----------------------------------------- |
| Read a list       | `useQuery<T>(sql, params?)`                                  | `sql.query<T>(sql, params?)` | `{ rows, loading, error, refresh }`       |
| Read one          | `useFirst<T>(sql, params?)`                                  | `sql.first<T>(sql, params?)` | `{ row, loading, error, refresh }`        |
| Execute SQL       | `useExec<T>(sql)` returns a callable write                   | `sql.exec(sql, params?)`     | Await the call for the core `ExecResult`. |
| Run a transaction | `useTransaction()` returns `{ transaction, loading, error }` | `sql.transaction(fn)`        | Await the callback result after commit.   |

Use plain SQL strings and [positional arrays or named parameters](../src/types/DB.ts). For a single row, specify `ORDER BY` when the first match matters and `LIMIT 1` to restrict the result. The row type `T` always describes one record. The result fields below have the same meaning across frameworks.

| Read state                              | `rows`      | `row`       |
| --------------------------------------- | ----------- | ----------- |
| No successful read for these inputs yet | `undefined` | `undefined` |
| Successful read with matches            | `T[]`       | `T`         |
| Successful read without matches         | `[]`        | `null`      |

### Framework equivalents

| Environment                                          | Setup                                                                                                                    | Reading results                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| React                                                | `<SqlProvider db="notes"><App /></SqlProvider>`                                                                          | `notes.rows` and `selected.row`                                            |
| [Vue 3](#vue-3-composables)                          | `app.use(createSql("notes"))`                                                                                            | Keep the result objects and read `notes.rows` and `selected.row` directly. |
| [Angular](#angular-dependency-injection-and-signals) | `provideSql("notes")` and `inject(Sql)`                                                                                  | `notes.rows()` and `selected.row()`                                        |
| SolidJS                                              | `<SqlProvider db="notes">` and [context](https://docs.solidjs.com/reference/solid-js/components-context/create-context/) | Accessors with owner cleanup                                               |
| Svelte                                               | [Component context](https://svelte.dev/docs/svelte/context)                                                              | Reactive state with component disposal                                     |
| Next.js and Nuxt                                     | React and Vue 3 adapters respectively                                                                                    | Client initialization, hydration and navigation examples                   |
| Native JavaScript                                    | `const db = await openDB("notes")`                                                                                       | `await db.query(sql, params)` returns the array directly.                  |

Keep framework dependencies optional and outside the [core scope](../agent-docs/01-discovery/03-scope.md). Share execution and transaction handling in the core. Each adapter owns its framework's state and cleanup. The [Quick Start](../vitepress-docs/getting-started.md) uses the appropriate adapter for seven framework setups and the core entry for native CDN and vanilla Vite.

### Loading, errors and refresh

- **Connection.** The React Provider, Vue app plugin or Angular provider owns one shared connection. Keep consumers mounted with `loading: true` and `error: null` during startup. Load the browser runtime and call [`openDB`](../src/main.ts) on the client. Wait for open and migrations before running SQL. On failure, end loading, expose the error and reject waiting calls. Report missing setup with the name of the required provider or plugin.
- **Reads.** Set `loading` for the initial automatic read and each later read. Read once when ready and again when the connection, SQL text or bound values change. Clear the old result on input changes. Equal values in a new array or object, ordinary rerenders, commits and version notifications trigger no reads. Ignore late results for an old input or disposed consumer.
- **Manual refresh.** Each consumer owns its result. `await refresh()` runs its current read once. Retain the last successful result while refreshing and on failure. Use `loading && rows === undefined` for initial list loading, or `loading && row === undefined` for a detail. Expose errors on the affected read and clear them on success.
- **Actions.** Declaring a write runs no SQL. Await the function in the event handler and catch its error there. An idle transaction starts with `loading: false` and `error: null`, even while the connection opens. A transaction reports only its own attempts. If opening failed, each attempted operation rejects with the provider’s original error.
- **Parameters.** Capture SQL and bound values when a read or action is requested, before awaiting startup or entering the [connection queue](../src/utils/mutex/mutex.ts). Preserve the [supported values](../src/types/DB.ts), including `bigint` and binary data. Never replay a pending write on a replacement connection.

The application chooses which views to refresh. A trigger can write to a second table and a view can read several tables. The adapters do not subscribe to [change notifications](../vitepress-docs/api.md#db-onchange-callback) automatically.

### Candidate behavior and compatibility

The implementation follows these Phase 1 choices. The [consumer projects](../tests/frameworks) compile directly against the archive. The [framework guide](../vitepress-docs/frameworks/index.md#adapters) lists the adapter imports included with the stable package.

| Import from `web-sqlite-js` | Optional peer            | Consumer versions | Runtime and types under `dist/`         |
| --------------------------- | ------------------------ | ----------------- | --------------------------------------- |
| Root                        | None                     | Native browser    | `index.js`, `index.d.ts`                |
| `/react`                    | React ^18.3.1 or ^19.0.0 | 18.3.1, 19.2.5    | `react.js`, `frameworks/react.d.ts`     |
| `/vue`                      | Vue ^3.5.0               | 3.5.26            | `vue.js`, `frameworks/vue.d.ts`         |
| `/angular`                  | Angular core ^21.0.0     | 21.2.28           | `angular.js`, `frameworks/angular.d.ts` |
| `/solid`                    | Solid ^1.9.0             | 1.9.12            | `solid.js`, `frameworks/solid.d.ts`     |
| `/svelte`                   | Svelte ^5.0.0            | 5.63.0            | `svelte.js`, `frameworks/svelte.d.ts`   |

Each adapter imports its own framework and a shared state module. The browser loads the standalone core after client setup. A server can import an adapter and render initial loading UI. A native app imports the root in the browser. To switch a database, replace the owner. In Solid or Svelte, remount the provider component with the new configuration.

**Refresh after a write.** Each active `refresh(): Promise<void>` runs one read. It resolves after the result is processed, or rejects with the read failure. The framework may paint later. The current read exposes the failure through `error` while keeping the last successful data. The caller can separate a committed write from its failed follow-up read.

```ts
async function submit(body: string) {
  await createNote(body);
  try {
    await refreshNotes();
  } catch {
    showSavedWithRetry(refreshNotes);
  }
}
```

**Concurrent reads.** `const results = await Promise.allSettled([refreshNotes(), refreshNotes()])` records two outcomes. The latest request alone owns the displayed result, error and loading state. Switching IDs resets the detail to `undefined` and starts its read. A late result for the previous ID cannot replace it. If the view is removed, its in-flight SQL may still finish. A new refresh on that disposed view rejects.

**Concurrent actions.** `await Promise.allSettled([add("one"), add("two")])` queues two independent writes in call order. A failure rejects that call without replaying either write. The caller owns pending write state. Each transaction action remains busy until all its calls settle. Its most recently requested call determines the final error. Release history and database names belong to setup. An open failure rejects waiting calls. Recreate the owner to retry setup.

### Saving a note and refreshing the right views

All three examples assume `notes(id, body)` and `logs(note_id, message)` exist. Each editor receives a numeric `noteId`. The snippets share the type `Note = { id: number; body: string }`. Pass the application's release history to create or migrate the schema on a new database.

#### React Hooks

Wrap the application once. Omit `releases` when the database name is all the app needs.

```tsx
import {
  SqlProvider,
  useDb,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/react";

function Root() {
  return (
    <SqlProvider db="notes" releases={releases}>
      <App />
    </SqlProvider>
  );
}
```

In the editor, destructure `rows` and `row` to name the list and the selected note. Give each refresh a name so a reader can see which queries run after a save.

```tsx
const { sqlite: db, loading, error } = useDb();
const { rows: notes, refresh: refreshNotes } = useQuery<Note>(
  "SELECT id, body FROM notes ORDER BY id",
);
const { row: selected, refresh: refreshSelected } = useFirst<Note>(
  "SELECT id, body FROM notes WHERE id = ?",
  [noteId],
);
const createNote = useExec<string>("INSERT INTO notes(body) VALUES (?)");
const save = useTransaction();

async function addNote(body: string) {
  await createNote(body);
  await refreshNotes();
}

async function editNote(body: string) {
  const id = noteId;
  await save.transaction(async (tx) => {
    await tx.exec("UPDATE notes SET body = ? WHERE id = ?", [body, id]);
    await tx.exec("INSERT INTO logs(note_id, message) VALUES (?, ?)", [
      id,
      "edited",
    ]);
  });
  await Promise.all([refreshNotes(), refreshSelected()]);
}
```

Adding a note refreshes the list. Editing the selected note refreshes both views. A separate log view owns its own refresh. If a read fails after commit, show the successful save and offer to retry only the read. Repeating the write can duplicate data.

Capture the target ID before starting the [transaction](../vitepress-docs/api.md#db-transaction-fn). In Vue use `const id = props.noteId` and in Angular use `const id = this.noteId()`. Both statements must use that ID even if the selection changes mid-save. Inside the callback, await only `tx.exec` and `tx.query` for database work. Awaiting an outer operation can block the transaction. Let callback failures propagate to roll back both writes. Refresh after commit.

#### Vue 3 composables

Install the [Vue plugin](https://vuejs.org/guide/reusability/plugins.html) once before mounting. Use `createSql("notes", { releases })` for migrations. The plugin provides the connection to the whole app, including its root component. Close it on [app unmount](https://vuejs.org/api/application.html#app-onunmount).

```ts
import { createApp } from "vue";
import { createSql } from "web-sqlite-js/vue";
import App from "./App.vue";

const app = createApp(App);
app.use(createSql("notes"));
app.mount("#app");
```

Call the four [composables](https://vuejs.org/guide/reusability/composables.html) in the editor's `<script setup>`. Keep the result object so Vue tracks the latest property access.

```vue
<script setup lang="ts">
import {
  useDb,
  useQuery,
  useFirst,
  useExec,
  useTransaction,
} from "web-sqlite-js/vue";

const props = defineProps<{ noteId: number }>();
const db = useDb();
const notes = useQuery<Note>("SELECT id, body FROM notes ORDER BY id");
const selected = useFirst<Note>(
  "SELECT id, body FROM notes WHERE id = ?",
  () => [props.noteId],
);
const createNote = useExec<string>("INSERT INTO notes(body) VALUES (?)");
const save = useTransaction();

async function addNote(body: string) {
  await createNote(body);
  await notes.refresh();
}
</script>

<template>
  <p v-if="db.loading">Opening the notebook…</p>
  <p v-else-if="db.error">{{ db.error.message }}</p>
  <p v-else-if="notes.loading && !notes.rows">Reading notes…</p>
  <p v-else-if="notes.error">{{ notes.error.message }}</p>
  <p v-if="selected.row">{{ selected.row.body }}</p>
  <ul>
    <li v-for="note in notes.rows" :key="note.id">{{ note.body }}</li>
  </ul>
</template>
```

Use `notes.rows` and `selected.row` in both script and template. Destructuring `const { rows } = notes` during setup captures the current result. Use `computed(() => notes.rows?.length ?? 0)` to derive a reactive count. Track `props.noteId` through the getter so changing it reruns only the detail read. Stop tracking when the editor unmounts. Convert reactive parameter arrays and objects to plain bindings before [Worker dispatch](../src/worker-bridge.ts). Apply the same rule to transaction bindings.

#### Angular dependency injection and signals

Register [one provider](https://angular.dev/guide/di/defining-dependency-providers) in the app. Use `provideSql("notes", { releases })` for migrations.

```ts
import { provideSql } from "web-sqlite-js/angular";

export const appConfig = { providers: [provideSql("notes")] };
```

Inject `Sql` once. Read `sql.sqlite()`, `sql.loading()` and `sql.error()` for the connection. Typing `this.sql.` should reveal `query`, `first`, `exec` and `transaction` in the editor. Create reads in component field initializers, inside Angular's [injection context](https://angular.dev/guide/di/dependency-injection-context). Event handlers call `exec`, `transaction` and `refresh` directly.

```ts
import { Component, inject, input } from "@angular/core";
import { Sql } from "web-sqlite-js/angular";

@Component({
  selector: "note-editor",
  template: `
    @if (notes.loading() && notes.rows() === undefined) {
      <p>Loading notes…</p>
    }
    @if (notes.error(); as error) {
      <p>{{ error.message }}</p>
    }
    @if (selected.row(); as note) {
      <p>{{ note.body }}</p>
    }
    <ul>
      @for (note of notes.rows() ?? []; track note.id) {
        <li>{{ note.body }}</li>
      }
    </ul>
  `,
})
export class NoteEditor {
  private readonly sql = inject(Sql);
  readonly noteId = input.required<number>();
  readonly notes = this.sql.query<Note>(
    "SELECT id, body FROM notes ORDER BY id",
  );
  readonly selected = this.sql.first<Note>(
    "SELECT id, body FROM notes WHERE id = ?",
    () => [this.noteId()],
  );

  async addNote(body: string) {
    await this.sql.exec("INSERT INTO notes(body) VALUES (?)", [body]);
    await this.notes.refresh();
  }
}
```

Read `rows`, `row`, `loading` and `error` as read-only [signals](https://angular.dev/guide/signals). Evaluate the parameter getter after Angular binds the [required input](https://angular.dev/errors/NG0950). Each read captures the calling component's [DestroyRef](https://angular.dev/api/core/DestroyRef) at creation. Destroying that component stops its reads. Only the owning injector closes the connection.

`sql.exec(sql, params?)` and `sql.transaction(fn)` return promises. Reuse the edit callback above with `this.sql.transaction`. For separate button states, keep signals such as `adding` and `addError` in the component. Wrap only the write in `try/catch/finally` and return on failure. Run the refresh after that block so a read failure cannot appear as a failed insert.

#### SolidJS and Svelte

[SolidJS](../tests/frameworks/solid.ts) uses the React operation names with Solid context and accessors. Place `<SqlProvider db="notes" releases={releases}>` around the editor. In a component, read `notes.rows()` and pass a getter for changing parameters. With `const db = useDb()`, read `db.loading()`, `db.error()` and `db.sqlite()`.

```ts
import { useFirst, useQuery } from "web-sqlite-js/solid";

const notes = useQuery<Note>("SELECT id, body FROM notes ORDER BY id");
const current = useFirst<Note>("SELECT * FROM notes WHERE id=?", () => [id()]);
```

[Svelte](../tests/frameworks/svelte.ts) calls `provideSql("notes", { releases })` during parent initialization. Connection, read and transaction state are readable stores. With `const db = useDb()`, a child can read `$db.loading`, `$db.error`, `$db.sqlite`, `$notes.rows` and `$current.row` in markup. The write is an ordinary function. SQL and bindings for reads can be plain values or stores.

```ts
import { writable } from "svelte/store";
import { useExec, useFirst, useQuery } from "web-sqlite-js/svelte";

const params = writable([1]);
const notes = useQuery<Note>("SELECT id, body FROM notes ORDER BY id");
const current = useFirst<Note>("SELECT * FROM notes WHERE id=?", params);
const add = useExec<string>("INSERT INTO notes(body) VALUES (?)");

async function submit(body: string) {
  await add(body);
  await notes.refresh();
}
```

### Implementation order and acceptance

1. **Connection lifecycle.** Test missing setup, startup failure, disposal during open, React Strict Mode, Vue app unmount, Angular injector destruction and remount. Removing one consumer leaves its siblings usable. [The registry](../src/registry/database-registry.ts) reserves a normalized name before opening finishes. Serialize replacement with pending open and close. Extend the [lifecycle coverage](../tests/e2e/database-discovery.e2e.test.ts).
2. **Read safety and state.** Have SQLite verify one read-only statement with result columns before executing any adapter read. Preserve the [core query behavior](../tests/e2e/inspection.e2e.test.ts), which permits `INSERT … RETURNING`. Apply the [cursor rejection cases](../tests/e2e/inspection-cursor.e2e.test.ts) on mount and refresh. Check empty results, startup errors and unchanged parameter values. Switching from note 1 to 2 during a read must leave only note 2 visible and the list untouched.
3. **Writes and recovery.** Test reactive arrays and named bindings, quotes, binary values and changes to a queued argument. Verify independent action states and return values. Switching notes mid-save must keep both writes on the original ID. Fail the log insert and verify rollback. A commit alone triggers zero reads. Adding a note refreshes only the list once. Fail that refresh and verify a retry runs no insert.
4. **Frameworks and packaging.** Start with React and Vue 3, then validate Angular and the remaining adapters against the same behaviors. Compile and run each example in a clean consumer. Verify server rendering never loads the browser runtime. Reload a user-created note without inserting it again. Confirm the native entry still works as a standalone single file.
5. **First use.** Ask developers familiar with each framework to find the four operations, predict which calls execute SQL, add a note and recover from a failed refresh. Record where they need the reference or mistake a refresh failure for a write failure.

Recheck the [candidate contract](#candidate-behavior-and-compatibility) and include every adapter in the pre-upload test.

## Typed write actions

A component declares a write once. The [shared writer](../src/frameworks/write.ts) binds the arguments when the handler calls the returned function. The form can keep a draft after a failed insert and retry a failed refresh separately.

### One function, three ways to specify inputs

| Declaration                                                                                 | Call from an event handler                              | Binding                                                                                                                       |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `const add = useExec<string>("INSERT INTO todos(title) VALUES (?)")`                        | `await add("Pack water")`                               | Bind one string as `["Pack water"]`.                                                                                          |
| `const add = useExec<[string, number]>("INSERT INTO todos(title, priority) VALUES (?, ?)")` | `await add("Buy tickets", 2)`                           | Bind both arguments in order for one row. Named tuple elements such as `[title: string, priority: number]` give editor hints. |
| `const add = useExec(buildInsert)`                                                          | `await add("Find map")` or `await add("Book train", 1)` | Infer the argument list from the synchronous callback below. Choose the SQL at invocation.                                    |

```ts
function buildInsert(title: string, priority?: number) {
  if (priority === undefined) {
    return { sql: "INSERT INTO todos(title) VALUES (?)", params: [title] };
  }
  return {
    sql: "INSERT INTO todos(title, priority) VALUES (?, ?)",
    params: [title, priority],
  };
}
```

The last two examples need a `priority` column. The example schema gives it a default of zero. Bind explicit zero in the second branch. Keep runtime values in [SQLParams](../src/types/DB.ts), including named bindings. Choose SQL fragments from trusted alternatives. The type parameter describes the input arguments, while each invocation returns `Promise<ExecResult>`. TypeScript cannot validate a schema or count placeholders in a SQL string.

A fixed statement with no bindings can be called as `const reset = useExec("UPDATE todos SET priority = 0")` followed by `await reset()` in an event handler. No example assumes implicit batching from an array. For an atomic batch, keep the explicit transaction and call `tx.exec` for each row. Array shorthand remains undecided.

### State and failure ownership

- **Connection.** The provider opens, migrates and closes one database. In React, `const { sqlite: db, loading, error } = useDb()` exposes that connection's state. During opening, `db` is unavailable. Opening ends on either success or failure. Only a successful open supplies `db`. Components leave closing to the provider.
- **Writes.** `useExec` returns a function with no `.exec`, `.loading`, `.error` or store subscription. Setup and rerenders invoke neither the builder nor the write. If opening has already failed, reject with the original connection error before calling the builder. Otherwise, evaluate the builder once, capture bindings before waiting for the current connection and execute once. A builder exception rejects the promise without running SQL. A pending write rejects with the original error if opening fails. Never redirect it to a replacement connection.
- **UI.** Handle a failed write at the call site. A form that disables submission while saving can track that pending operation locally. Overlapping calls settle independently. A failed insert leaves a healthy connection usable.
- **Reads.** `useQuery` and `useFirst` report their own read attempts, including the initial automatic read. A successful write triggers no implicit reads. Refresh after commit and retry a failed refresh separately. The transaction still exposes `transaction`, `loading` and `error` through the framework’s usual state model.

### Framework impact

| Environment                                         | How to apply the design                                                                                                                                                                                                                                                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [React](../src/frameworks/react.ts) and Next.js     | Declare the function below `SqlProvider`, in a Client Component for Next.js. Keep the function stable across rerenders with unchanged inputs. A render must never run a builder.                                                                                                                                                      |
| [Vue 3](../src/frameworks/vue.ts) and Nuxt          | Keep `createSql` and call the composable in setup. Preserve existing string, ref and SQL getter inputs. At invocation a getter returns a string and a builder returns `{ sql, params }`. A zero-argument builder is possible, so function arity cannot distinguish them. Avoid evaluating the builder through `toValue` during setup. |
| [SolidJS](../src/frameworks/solid.ts)               | Use the same three signatures under `SqlProvider`. Read any changing input when the handler calls the function. Keep writes out of reactive effects.                                                                                                                                                                                  |
| [Svelte](../src/frameworks/svelte.ts)               | Declare the function during component initialization under `provideSql`. Call `add(title)` directly. A form that needs pending state owns it locally. Read results remain stores.                                                                                                                                                     |
| [Angular](../src/frameworks/angular.ts)             | Keep `inject(Sql)`. A typed method such as `add(title: string, priority: number)` calls `this.sql.exec(insert, [title, priority])`. For dynamic SQL, call `buildInsert` inside the method and pass its SQL and params to the service. No additional hook is needed.                                                                   |
| [HTML and CDN](../vitepress-docs/frameworks/cdn.md) | Keep the core `db.exec(sql, params)` contract. A plain function can encapsulate the same binding logic.                                                                                                                                                                                                                               |

### Migration and acceptance

These API changes require a breaking release. The [website](../vitepress-docs/frameworks/index.md#typed-writes) and its live examples continue to target the package users can install. Update the site pin, examples and CDN URLs together after publication.

| Existing code                                                   | Replacement in this checkout                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `const write = useExec(insert)` then `await write.exec([body])` | `const add = useExec<string>(insert)` then `await add(body)`                                                 |
| `write.loading` and `write.error`                               | Use `useDb()` for opening. Track pending form submissions locally and catch a rejected write in the handler. |
| Vue `list.rows.value`, `latest.row.value`, `list.loading.value` | Use `list.rows`, `latest.row`, `list.loading`. Remove any `proxyRefs` wrapper around these results.          |

1. Compile the three forms and a statement without parameters. Check missing, extra, reversed and mistyped arguments, optional arguments and the absence of action properties. Verify Vue SQL getters and zero-argument builders independently.
2. In each adapter, verify no writes on setup, rerender or hydration. Check one write per call with quotes, an omitted priority and an explicit zero. Verify the returned change count and the rows after reload.
3. Fail initialization, throw in a builder and reject a constraint separately. Check the correct promise and connection state in each case. Repeat [C1–C7](DEVELOPER_ADOPTION_MILESTONES.md#f1--shared-behavior-verified-on-the-browser-database) with the new write contract, including disposal, transaction rollback and refresh-only recovery.

## P1 and P2 · Product work

| Work                              | First implementation or experiment                                                                                                                                                                                                                        | Acceptance evidence                                                                                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Import and recovery               | Define the destination, conflict handling and relationship to [migration history](../vitepress-docs/releases.md) before writing. Start with a separate destination. An [export](EXPORT_AND_INSPECTION_CHARTER.md) contains the active main database only. | Round-trip user rows and schema. Exercise corrupt input, insufficient storage, cancellation and incompatible versions. Existing data and metadata survive failure.      |
| Batch writes                      | Compare 10,000 bound inserts in one transaction with a grouped Worker request. Hold the browser, SQL, durability settings and input constant.                                                                                                             | Record elapsed time, Worker messages, row counts and failure rollback. Decide whether the gain justifies another API.                                                   |
| Vite, Drizzle and Kysely          | Provide a Vite plugin for development headers and document production configuration separately. Demonstrate Drizzle and Kysely with one small app each.                                                                                                   | Install in clean projects, verify parameter binding, read results, transaction failure where supported and persistence after reload.                                    |
| Reactive queries (deferred)       | Outside Phase 1. Evaluate table-specific invalidation and cross-tab delivery separately from manual refresh.                                                                                                                                              | Test changed parameters, unrelated writes, failures, rollback and unmount. Test two tabs before claiming cross-tab updates.                                             |
| Hosting without isolation headers | Evaluate an alternative OPFS backend against current storage, concurrency and compatibility needs.                                                                                                                                                        | Test an actual host without isolation, concurrent access, reopening existing files and recovery. Never silently substitute transient storage for requested persistence. |

For library changes, cover the affected main-thread and Worker paths. Run `npm test` during development and `npm run package:check` on the clean candidate commit. Verify that a plain consumer can still load the standalone root bundle without a framework. Record the tested revision, package, browser, results and remaining limits for each milestone. Track local verification, publication and production checks separately.
