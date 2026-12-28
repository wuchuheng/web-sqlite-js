# Web SQLite developer adoption charter

**Planning baseline** — 2026-12-28, revision `43711b9`. The documentation scope and the [Phase 1 framework contract](#framework-integrations) are agreed directions. Routes and delivery order within a priority remain proposals. The framework APIs have a local implementation under review.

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

| Section                    | Purpose                                                                 | First deliverable                                                                                                                  | Illustration and proof                                                                                                                 |
| -------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Blog · `/blog`             | Explain an engineering question with a dated experiment and its limits. | _Did SQLite Really Save That Row?_ Show how startup inserts can mask lost data.                                                    | Diagram the write and read paths. Reload without repeating the write and independently check the downloaded file's rows and integrity. |
| Tutorials · `/tutorials`   | Guide the reader from an empty project to a working application.        | Build a notes app. Create a note, mark it complete, reload, filter and export. Follow with a to-do app and database backup.        | Show the finished app and diagram the click, commit, refresh and reload. Verify the user's own note survives.                          |
| Frameworks · `/frameworks` | Teach setup, shared access, queries and cleanup in each environment.    | Start with the same notes feature in React and Vue 3. Link each guide to its Quick Start configuration, articles and app tutorial. | Diagram who opens the connection and which views the app refreshes after a save. Include the plain JavaScript equivalent.              |

Each tutorial lists prerequisites, the files to create, runnable steps, expected results, a failure to diagnose and a safe way to start again. Link to shared storage and SQL guidance. Explain what offline use requires beyond keeping a database in OPFS. Reserve restore instructions for a tested import path.

### Blog series by environment

Give each of the seven framework chapters and the native JavaScript chapter two separate illustrated articles. The first takes the shortest path to a working query. The second explains why relationships matter in a real UI. Use the following working titles.

| Chapter                   | First query                               | Local relational data                                                |
| ------------------------- | ----------------------------------------- | -------------------------------------------------------------------- |
| React                     | How to Use SQLite in React                | How to Use a Local Relational Database in React                      |
| Vue 3                     | How to Use SQLite in Vue 3                | How to Use a Local Relational Database in Vue 3                      |
| SolidJS                   | How to Use SQLite in SolidJS              | How to Use a Local Relational Database in SolidJS                    |
| Svelte                    | How to Use SQLite in Svelte               | How to Use a Local Relational Database in Svelte                     |
| Angular                   | How to Use SQLite in Angular              | How to Use a Local Relational Database in Angular                    |
| Next.js                   | How to Use SQLite in Next.js              | How to Use a Local Relational Database in Next.js                    |
| Nuxt                      | How to Use SQLite in Nuxt                 | How to Use a Local Relational Database in Nuxt                       |
| Native JavaScript via CDN | How to Use SQLite in Plain HTML via a CDN | How to Use a Local Relational Database in Plain JavaScript via a CDN |

- **First query.** Show the exact entry file, hosting headers, browser initialization, a bound write, the rendered result and a reload with no repeat insert. Diagram where the browser opens the database. Focus on the chapter's actual lifecycle or rendering boundary.
- **Local relational data.** Extend the example with notebooks and notes joined by `notes.notebook_id`. Draw the one-to-many relationship. Show a joined list, commit a related pair of writes together and demonstrate that a failed second write leaves neither change. Show the framework's own update and teardown behavior.
- **Native JavaScript.** Start with [one HTML file](../samples/cdn.html) and a versioned ES module import from jsDelivr. Keep this path usable without npm, a bundler, a framework or a Provider. Serve over HTTPS or localhost with both isolation headers. Use ordinary DOM event handlers and the public database API. Keep the vanilla Vite setup available separately.

The two series account for 16 posts. The reload experiment and other engineering articles are separate. Follow-up topics include Worker communication, IndexedDB selection, measuring a single-file WASM build, inspecting slow queries in DevTools and recovering from failed schema upgrades.

### Illustration and site checks

- Include an explanatory visual in every new post and tutorial. Reuse an accurate diagram or draw the relevant flow in [D2](../vitepress-docs/diagrams). Check in the matching SVG under `vitepress-docs/public/diagrams/`. Use real screenshots with sample data for observable UI results. Include useful alt text and explain the takeaway in the article.
- Follow the [existing renderer](../vitepress-docs/scripts/render-diagrams.ts). D2 v0.11.0 regenerates SVGs. A build without that version only checks that the files exist. Use lowercase, hyphenated names and a matching `-mobile` variant when labels become hard to read. Check both themes, phone and desktop widths, zoom and keyboard dismissal.
- Use VitePress Markdown, [navigation and local search](../vitepress-docs/.vitepress/config.ts) and [page metadata](../vitepress-docs/.vitepress/seo.ts). Verify titles, descriptions, canonical URLs, sitemap entries, search results and direct reloads of article and legacy URLs. Update the hand-maintained documentation links.
- Register complete JavaScript examples explicitly in [check-examples.ts](../vitepress-docs/scripts/check-examples.ts). Use separate tutorial databases. For persistence, reload the same origin and browser profile without writing the test row again. Verify snapshot contents independently. Use [check-site.ts](../vitepress-docs/scripts/check-site.ts) for navigation and browser behavior. Run `npm run docs:build` and `npm run docs:check`.

### Publication and feedback

For self-published tutorials, publish the original on the project site and point syndicated copies such as DEV back to its canonical URL. For an outlet requiring unpublished work, pitch the outline first. Share a working, sign-up-free demo for Show HN. Disclose project affiliation and follow each channel's authorship rules. Check external links and examples before promotion.

Record the article URL, date, tested package and browser, referral traffic where available, questions from readers and evidence of use in external projects. Compare non-release weeks and track public dependents separately. npm downloads include indirect installs. Retain the [first-time user tasks](DOCUMENTATION_EXPERIENCE_CHARTER.md#what-success-looks-like) as usability checks. Report unmeasured outcomes explicitly.

## Framework integrations

**Phase 1 decision · 2026-12-29.** Use each framework's usual setup and the same four database operations. Developers should be able to predict when SQL runs, see whether a read returns one row or many, and retry a failed read without repeating a write. The published 2.6.1 package exports only the core entry. The following adapter examples require the [local candidate](../package.json).

### Four database operations

| Operation         | React Hooks and Vue composables                              | Angular service              | Result                                    |
| ----------------- | ------------------------------------------------------------ | ---------------------------- | ----------------------------------------- |
| Read a list       | `useQuery<T>(sql, params?)`                                  | `sql.query<T>(sql, params?)` | `{ rows, loading, error, refresh }`       |
| Read one          | `useFirst<T>(sql, params?)`                                  | `sql.first<T>(sql, params?)` | `{ row, loading, error, refresh }`        |
| Execute SQL       | `useExec(sql)` returns `{ exec, loading, error }`            | `sql.exec(sql, params?)`     | Await the call for the core `ExecResult`. |
| Run a transaction | `useTransaction()` returns `{ transaction, loading, error }` | `sql.transaction(fn)`        | Await the callback result after commit.   |

Use plain SQL strings and [positional arrays or named parameters](../src/types/DB.ts). For a single row, specify `ORDER BY` when the first match matters and `LIMIT 1` to restrict the result. The row type `T` always describes one record. The result fields below have the same meaning across frameworks.

| Read state                              | `rows`      | `row`       |
| --------------------------------------- | ----------- | ----------- |
| No successful read for these inputs yet | `undefined` | `undefined` |
| Successful read with matches            | `T[]`       | `T`         |
| Successful read without matches         | `[]`        | `null`      |

### Framework equivalents

| Environment                                          | Setup                                                                                                                    | Reading results                                                                               |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| React                                                | `<SqlProvider db="notes"><App /></SqlProvider>`                                                                          | `notes.rows` and `selected.row`                                                               |
| [Vue 3](#vue-3-composables)                          | `app.use(createSql("notes"))`                                                                                            | Destructure refs as `rows: notes` and `row: selected`. Templates read `notes` and `selected`. |
| [Angular](#angular-dependency-injection-and-signals) | `provideSql("notes")` and `inject(Sql)`                                                                                  | `notes.rows()` and `selected.row()`                                                           |
| SolidJS                                              | `<SqlProvider db="notes">` and [context](https://docs.solidjs.com/reference/solid-js/components-context/create-context/) | Accessors with owner cleanup                                                                  |
| Svelte                                               | [Component context](https://svelte.dev/docs/svelte/context)                                                              | Reactive state with component disposal                                                        |
| Next.js and Nuxt                                     | React and Vue 3 adapters respectively                                                                                    | Client initialization, hydration and navigation examples                                      |
| Native JavaScript                                    | `const db = await openDB("notes")`                                                                                       | `await db.query(sql, params)` returns the array directly.                                     |

Keep framework dependencies optional and outside the [core scope](../agent-docs/01-discovery/03-scope.md). Share execution and transaction handling in the core. Each adapter owns its framework's state and cleanup. The [Quick Start](../vitepress-docs/getting-started.md) uses a [shared core example](../vitepress-docs/.vitepress/quick-start/run-query.js) across nine setups including SolidJS, native CDN and vanilla Vite.

### Loading, errors and refresh

- **Connection.** The React Provider, Vue app plugin or Angular provider owns one shared connection. Keep consumers mounted with `loading: true` and `error: null` during startup. Load the browser runtime and call [`openDB`](../src/main.ts) on the client. Wait for open and migrations before running SQL. On failure, end loading, expose the error and reject waiting calls. Report missing setup with the name of the required provider or plugin.
- **Reads.** Set `loading` during startup and every read. Read once when ready and again when the connection, SQL text or bound values change. Clear the old result on input changes. Equal values in a new array or object, ordinary rerenders, commits and version notifications trigger no reads. Ignore late results for an old input or disposed consumer.
- **Manual refresh.** Each consumer owns its result. `await refresh()` runs its current read once. Retain the last successful result while refreshing and on failure. Use `loading && rows === undefined` for initial list loading, or `loading && row === undefined` for a detail. Expose errors on the affected read and clear them on success.
- **Actions.** In React and Vue, declare SQL with `useExec(sql)` and bind values when calling `exec(params?)`. Each action reports its own `loading` and `error`. Once ready, it stays idle until called. Set `loading` during execution, clear it on completion and clear any previous error on success. In Angular, call the service methods directly and keep any per-action UI state in the component. Only an explicit call runs a write or transaction. Failures reject the caller's promise.
- **Parameters.** Capture SQL and bound values when a read or action is requested, before awaiting startup or entering the [connection queue](../src/utils/mutex/mutex.ts). Preserve the [supported values](../src/types/DB.ts), including `bigint` and binary data. Never replay a pending write on a replacement connection.

[Change notifications](../vitepress-docs/api.md#db-onchange-callback) carry no table names. An update to `users` may also insert into `logs` through a trigger. The application chooses which views to refresh. Phase 1 adds no `live` option, database subscriptions, table tracking or cross-tab synchronization.

### Candidate behavior and compatibility

The implementation follows these Phase 1 choices. The [consumer projects](../tests/frameworks) compile directly against the archive. Review the package decision separately from the public guides, which still target the published core.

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
  await createNote.exec([body]);
  try {
    await refreshNotes();
  } catch {
    showSavedWithRetry(refreshNotes);
  }
}
```

**Concurrent reads.** `const results = await Promise.allSettled([refreshNotes(), refreshNotes()])` records two outcomes. The latest request alone owns the displayed result, error and loading state. Switching IDs resets the detail to `undefined` and starts its read. A late result for the previous ID cannot replace it. If the view is removed, its in-flight SQL may still finish. A new refresh on that disposed view rejects.

**Concurrent actions.** `await Promise.allSettled([add.exec(["one"]), add.exec(["two"])])` queues two independent writes in call order. A failure rejects that call without replaying either write. Each action remains busy until all its calls settle. Its most recently requested call determines the final error. Angular applications track their own action state. Release history and database names belong to setup. An open failure rejects waiting calls. Recreate the owner to retry setup.

### Saving a note and refreshing the right views

All three examples assume `notes(id, body)` and `logs(note_id, message)` exist. Each editor receives a numeric `noteId`. The snippets share the type `Note = { id: number; body: string }`. Pass the application's release history to create or migrate the schema on a new database.

#### React Hooks

Wrap the application once. Omit `releases` when the database name is all the app needs.

```tsx
import {
  SqlProvider,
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
const { rows: notes, refresh: refreshNotes } = useQuery<Note>(
  "SELECT id, body FROM notes ORDER BY id",
);
const { row: selected, refresh: refreshSelected } = useFirst<Note>(
  "SELECT id, body FROM notes WHERE id = ?",
  [noteId],
);
const createNote = useExec("INSERT INTO notes(body) VALUES (?)");
const save = useTransaction();

async function addNote(body: string) {
  await createNote.exec([body]);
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

Call the four [composables](https://vuejs.org/guide/reusability/composables.html) in the editor's `<script setup>`. Return a plain object containing refs and functions so destructuring preserves reactivity.

```vue
<script setup lang="ts">
import { useQuery, useFirst, useExec, useTransaction } from "web-sqlite-js/vue";

const props = defineProps<{ noteId: number }>();
const {
  rows: notes,
  loading,
  error,
  refresh,
} = useQuery<Note>("SELECT id, body FROM notes ORDER BY id");
const { row: selected } = useFirst<Note>(
  "SELECT id, body FROM notes WHERE id = ?",
  () => [props.noteId],
);
const { exec: createNote } = useExec("INSERT INTO notes(body) VALUES (?)");
const save = useTransaction();

async function addNote(body: string) {
  await createNote([body]);
  await refresh();
}
</script>

<template>
  <p v-if="loading && notes === undefined">Loading notes…</p>
  <p v-if="error">{{ error.message }}</p>
  <p v-if="selected">{{ selected.body }}</p>
  <ul>
    <li v-for="note in notes" :key="note.id">{{ note.body }}</li>
  </ul>
</template>
```

Script code reads `notes.value` and `selected.value`. The template unwraps those refs. Track `props.noteId` through the getter so changing it reruns only the detail read. Stop tracking when the editor unmounts. Convert reactive parameter arrays and objects to plain bindings before [Worker dispatch](../src/worker-bridge.ts). Apply the same rule to transaction bindings.

#### Angular dependency injection and signals

Register [one provider](https://angular.dev/guide/di/defining-dependency-providers) in the app. Use `provideSql("notes", { releases })` for migrations.

```ts
import { provideSql } from "web-sqlite-js/angular";

export const appConfig = { providers: [provideSql("notes")] };
```

Inject `Sql` once. Typing `this.sql.` should reveal `query`, `first`, `exec` and `transaction` in the editor. Create reads in component field initializers, inside Angular's [injection context](https://angular.dev/guide/di/dependency-injection-context). Event handlers call `exec`, `transaction` and `refresh` directly.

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

[SolidJS](../tests/frameworks/solid.ts) uses the React operation names with Solid context and accessors. Place `<SqlProvider db="notes" releases={releases}>` around the editor. In a component, read `notes.rows()` and pass a getter for changing parameters.

```ts
import { useFirst, useQuery } from "web-sqlite-js/solid";

const notes = useQuery<Note>("SELECT id, body FROM notes ORDER BY id");
const current = useFirst<Note>("SELECT * FROM notes WHERE id=?", () => [id()]);
```

[Svelte](../tests/frameworks/svelte.ts) calls `provideSql("notes", { releases })` during parent initialization. The four operations expose readable stores. A child can read `$notes.rows`, `$current.row` and `$add.loading` in markup. SQL and bindings for reads can be plain values or stores.

```ts
import { writable } from "svelte/store";
import { useExec, useFirst, useQuery } from "web-sqlite-js/svelte";

const params = writable([1]);
const notes = useQuery<Note>("SELECT id, body FROM notes ORDER BY id");
const current = useFirst<Note>("SELECT * FROM notes WHERE id=?", params);
const add = useExec("INSERT INTO notes(body) VALUES (?)");

async function submit(body: string) {
  await add.exec([body]);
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

## P1 and P2 · Product work

| Work                              | First implementation or experiment                                                                                                                                                                                                                        | Acceptance evidence                                                                                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Import and recovery               | Define the destination, conflict handling and relationship to [migration history](../vitepress-docs/releases.md) before writing. Start with a separate destination. An [export](EXPORT_AND_INSPECTION_CHARTER.md) contains the active main database only. | Round-trip user rows and schema. Exercise corrupt input, insufficient storage, cancellation and incompatible versions. Existing data and metadata survive failure.      |
| Batch writes                      | Compare 10,000 bound inserts in one transaction with a grouped Worker request. Hold the browser, SQL, durability settings and input constant.                                                                                                             | Record elapsed time, Worker messages, row counts and failure rollback. Decide whether the gain justifies another API.                                                   |
| Vite, Drizzle and Kysely          | Provide a Vite plugin for development headers and document production configuration separately. Demonstrate Drizzle and Kysely with one small app each.                                                                                                   | Install in clean projects, verify parameter binding, read results, transaction failure where supported and persistence after reload.                                    |
| Reactive queries (deferred)       | Outside Phase 1. Evaluate table-specific invalidation and cross-tab delivery separately from manual refresh.                                                                                                                                              | Test changed parameters, unrelated writes, failures, rollback and unmount. Test two tabs before claiming cross-tab updates.                                             |
| Hosting without isolation headers | Evaluate an alternative OPFS backend against current storage, concurrency and compatibility needs.                                                                                                                                                        | Test an actual host without isolation, concurrent access, reopening existing files and recovery. Never silently substitute transient storage for requested persistence. |

For library changes, cover the affected main-thread and Worker paths. Run `npm test` during development and `npm run package:check` on the clean candidate commit. Verify that a plain consumer can still load the standalone root bundle without a framework. Record the tested revision, package, browser, results and remaining limits for each milestone. Track local verification, publication and production checks separately.
