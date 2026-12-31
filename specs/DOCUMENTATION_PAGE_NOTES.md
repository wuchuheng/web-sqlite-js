# Reading notes for the Web SQLite documentation

Start with [the editorial review](DOCUMENTATION_EDITORIAL_REVIEW.md) for the argument and [the React draft](DOCUMENTATION_REACT_PILOT.md) for an example. Use this appendix when editing an individual page. Each heading opens the source at the relevant passage in the reviewed tree. The suggested edits describe a possible revision.

[First visit](#first-visit) · [Guides](#guides) · [Tutorials](#tutorials) · [Frameworks](#frameworks) · [Blog](#blog) · [DevTools and troubleshooting](#devtools-and-troubleshooting) · [API reference](#api-reference)

## First visit

### [Package README](../README.md#L3)

A worker, WebAssembly, OPFS, browser profiles and clearing site data all arrive before a reader sees the note. The [second run](../README.md#L39) gives the strongest reason to install. Lead with “Save a note in your browser. Close the page and read it again without a database server.” Keep the storage boundary, backup warning and headers above the example. Tell readers why removing both writes makes the second run useful.

### [Homepage](../vitepress-docs/index.md#L2)

The [headline](../vitepress-docs/.vitepress/theme/components/home-demo/HeroHeader.vue#L43) promises a row that survives reload. The [demo and practice editor](../vitepress-docs/.vitepress/theme/components/HomePage.vue#L38) use different databases. Put the invitation beside the practice control. “Replace Sam with a made-up name you’ll recognize. Run it once and reload. Can you find your row?” Label the switch to the separate practice file so the change of rows makes sense.

### [Why Web SQLite?](../vitepress-docs/why.md#L9)

The field researcher gives us a reason to care. Two consecutive comparisons then ask readers to track five products through storage, execution, upgrades and recovery. Stay with the researcher. Can she find yesterday’s observations? Can she add a column without losing them? Can a colleague see them on another device? Answer that last question early for readers who need sync. Keep the comparison for shortlisting.

### [Examples](../vitepress-docs/examples.md#L15)

The reader inserts Sam in the Playground. The next exercise moves to Vite, a new file and “Send the invoice”. It is easy to keep following the page as one exercise. End the Playground path at the reloaded row. Give the new project its own entry point and a first line explaining where to paste JavaScript. Keep the CDN path available to readers without a build.

### [Quick Start](../vitepress-docs/getting-started.md#L359)

Choosing a setup already hides unrelated configurations. The [isolation check](../vitepress-docs/getting-started.md#L188) gives a useful branch before SQL. Ten related-guide bullets compete for attention after the first successful reload. Continue with the row on screen. Offer to inspect Alice or the saved task. If the row is absent, link straight to the storage check. Keep the broad directory in navigation.

## Guides

### [Working with SQLite](../vitepress-docs/essentials.md#L26)

Alice’s contact changes three times in one runnable module. Readers see why the `WHERE` clause matters only after the delete. Warn before the edit that omitting the filter affects every row. Give readers one thing to watch in the console, the email changing from home to work and then disappearing. Keep the full temporary-table example copyable.

### [Transactions](../vitepress-docs/transactions.md#L56)

The two complete modules make it easy to run either case independently. The small change responsible for losing Bob sits deep in the second one. Explain why the callback uses `tx` before it runs. After the successful run, show [the added throw](../vitepress-docs/transactions.md#L79) and ask which log entry will remain. Let a reader reveal the second runnable module to check.

### [Persistent storage](../vitepress-docs/storage.md#L11)

Version files and metadata appear before the [two local URLs](../vitepress-docs/storage.md#L20) that explain how Alice can seem to disappear. Open with Alice on port 5173 and the same app on 4173. Point to the changed port, introduce “origin”, then read on 5173 without inserting. Keep the old-layout backup warning before any upgrade. Offer the directory tree when someone needs to locate a file.

### [Database migrations](../vitepress-docs/releases.md#L13)

The opening promises to give existing users a role. Development copies, seed previews and rollback rules interrupt before the reader meets Alice. Keep the upgrade warning. Bring [the existing-user rehearsal](../vitepress-docs/releases.md#L72) forward. Read Alice in version 1.0.0 and find her again as a reader in 1.1.0. Introduce development copies when a reader wants to try a change locally.

### [Deployment and HTTP headers](../vitepress-docs/deployment.md#L15)

The opening correctly identifies the host serving HTML. The actual `window.crossOriginIsolated` check follows six server sections. Keep the server chooser. Put the expected `true` beside it. Trace one Vite project from local URL to Cloudflare, checking each URL after its own change. Link to the existing response screenshot if the result is false.

### [Browser compatibility](../vitepress-docs/browser-compatibility.md#L22)

The table already gives the next test for each failed check. The [WebKit run](../vitepress-docs/browser-compatibility.md#L45) is a convincing reason to check storage separately, embedded in the browser discussion. Put the two observed values beside the storage row. Isolation passed while file access was missing in that run. Let readers with all checks passing go straight to writing and reopening one real row.

## Tutorials

### [Index](../vitepress-docs/tutorials/index.md#L11)

Two adjacent Field notes entries look like consecutive chapters. Each opens a separate database, so a reader can arrive at the second with an apparently missing note. Label the choices “Build one feature at a time” and “Explore the finished notebook”. Mention the fresh notebook at the handoff and give readers a new sample note to enter.

### [Build Field notes in three steps](../vitepress-docs/tutorials/steps.md#L10)

The [step control](../vitepress-docs/.vitepress/theme/components/TutorialSteps.vue#L14) loads three working versions over one database. The invitation to revisit the earlier form leaves the strongest discovery unstated. After checking a note, ask what will happen in step 2. Go back, then return to step 3. Let the reappearing checkmark lead into the difference between a stored flag and a rendered checkbox.

### [Build a notes app that remembers a checkmark](../vitepress-docs/tutorials/notes.md#L37)

“Filter & export” shows the filter query alone. The [download handler](../vitepress-docs/public/labs/notes.html#L124) is outside the excerpt and the file check follows a Python server setup. With one of two notes visible, ask how many the download will contain. Show the filtered read beside `db.download()` and link to the independent file check immediately. Offer local setup afterward.

### [Build a task list with batch entry](../vitepress-docs/tutorials/todos.md#L10)

The duplicate checklist makes a good opening. The prompt gives away the outcome before readers can distinguish an unchanged screen from a verified rollback. After the duplicate fails, ask “Did Buy tickets survive?” Choose **Read tasks** to get fresh evidence. Put the rollback diagram here, warn that **Finish** deletes the row before asking for a click, then offer local setup.

### [Keep two snapshots of a draft](../vitepress-docs/tutorials/backup.md#L11)

“Check the files” shows [a read of the open database](../vitepress-docs/public/labs/backup.html#L65). The two commands that actually compare the files appear below unrelated hosting instructions. Ask how equally sized files could contain different revisions. Save both before reloading and put [the comparison commands](../vitepress-docs/tutorials/backup.md#L85) beside step 3. Only then reload to discover what happens to the links.

## Frameworks

### [Index](../vitepress-docs/frameworks/index.md#L39)

The first table helps readers choose an adapter. The next asks them to compare the syntax for reads and a pending insert across frameworks before they have seen a task appear. Keep the chooser. Follow one Add click through the list and Latest. Offer the syntax comparison after that example. Keep the preview signatures folded and distinguish them from the released helper.

### [React](../vitepress-docs/frameworks/react.md#L61)

The form’s placeholder suggests two comma-separated titles while the instructions ask for one. Even a single insert needs two explicit reads to update the screen, a fact tucked under “Save a batch”. Ask readers to add “Pack water” and find it in both views. Trace the [submit handler](../vitepress-docs/frameworks/examples/React.tsx#L43) from one insert to both refreshes. Explain why another render is safe before trying a duplicate batch.

### [Vue 3](../vitepress-docs/frameworks/vue.md#L51)

One paragraph introduces the initial value, an empty array, a nested ref and a second way to unpack the query. The example uses only the nested form. Follow the submit event to the new row in [the loop](../vitepress-docs/frameworks/examples/Vue.vue#L58). Explain why that expression needs `.value`. Show the empty list on first use and save destructuring for an optional tip.

### [Angular](../vitepress-docs/frameworks/angular.md#L53)

The signal syntax explains how to render rows. The reader still has to connect the disabled Add button, the pending write and the returning list across separate sections. Start at Add. Follow [the saving signal](../vitepress-docs/frameworks/examples/Angular.ts#L61) through the write and refresh, then show how `@for` picks up the result. Discuss provider lifetime when leaving the route.

### [SolidJS](../vitepress-docs/frameworks/solid.md#L53)

The warning about reading `list.rows()` once in setup is easy to skim past. It explains a puzzling result when Latest updates and the list stays frozen. In a local copy, try capturing the rows once. Add a task, compare both views, then move the accessor into `<For>`. Explain separately what reruns the SQL and what updates the DOM.

### [Svelte](../vitepress-docs/frameworks/svelte.md#L47)

The difference between reading a store and calling its methods appears in pieces. Readers must infer when to use the dollar sign. Trace Refresh from `list.refresh()` to the rendered `$list.rows`. Repeat the same distinction with `add.exec` and `$add.loading`. Discuss splitting the provider and form once both controls work.

### [Next.js](../vitepress-docs/frameworks/next.md#L77)

The shared React demo lets readers check persistence. The Next.js experiment with client navigation sits under “Verify a rollback”, where readers are looking for transaction behavior. Label what the embedded demo proves. Follow `"use client"` with a local visit to `/tasks`, navigation away and a return. Explain hydration there. Move the TypeScript resolution fallback into troubleshooting.

### [Nuxt](../vitepress-docs/frameworks/nuxt.md#L29)

The embedded Vue form looks complete, but the Nuxt plugin that supplies its connection lives outside the preview. The route test arrives after rollback. Identify the two reusable files beside the demo. Add the Nuxt plugin and tasks page, then leave and return via `NuxtLink`. Use the return visit to explain which queries restart and why the plugin stays available.

### [Plain JavaScript via a CDN](../vitepress-docs/frameworks/cdn.md#L15)

The first source view opens on a long block of CSS. The small experiment with an apostrophe and two reads comes much later, after the lifecycle diagram has switched to Alice. Save “Sam's notebook” and choose Read notes twice. Put [the two call paths](../vitepress-docs/public/labs/cdn-notes.html#L153) beside the result. Carry that note through the diagram. Keep the complete HTML available and make the task app a separate next step.

## Blog

These notes describe the original article pairs. The [blog index](../vitepress-docs/blog/index.md) now lists one app per framework. For the retired files and original line numbers, use the Git tree in [Evidence and limits](DOCUMENTATION_EDITORIAL_REVIEW.md#evidence-and-limits).

### [Index](../vitepress-docs/blog/index.md#L13)

The introduction poses two useful tasks. The table drops them for eight repetitions of “First query” and “Local relational data”. Keep the environment lookup. Use “Save a note and reload” and “Keep a failed save from leaving an empty notebook” as column headings.

### [Did SQLite really save that row?](../vitepress-docs/blog/sqlite-after-reload.md#L9)

A familiar row reappears. Three lines of SQL reveal why that proves so little. The later UUID instruction can make the experiment seem harder than it is. Keep this opening. Ask for a phrase the startup code could never guess and one checkmark. Offer the independent file check after that first result.

### [HTML first query](../vitepress-docs/blog/cdn-sqlite.md#L28)

The diagram switches to Alice. To find the save decision readers must open a file with over a hundred lines of styling and setup. Follow one note through Save and Read notes. Show [the short conditional](../vitepress-docs/public/labs/cdn-notes.html#L153) by the buttons. Keep the full file expandable.

### [HTML relationships](../vitepress-docs/blog/cdn-sqlite.md "Reviewed file: cdn-relational.md#L34")

The article calls the notebook field the second input. The [live form](../vitepress-docs/public/labs/cdn-books.html#L118) puts it first. Use the field labels. “Type an unused name in Notebook. Leave Note empty. What should be left after Save fails?” Explain the missing required attribute here.

### [React first query](../vitepress-docs/blog/react-sqlite.md#L9)

The opener promises to investigate repeated renders. The closing exercise checks reload and manual reads. Trace a single submission through [the handler](../vitepress-docs/blog/examples/React.tsx#L21). Show why rendering the new list cannot call the insert again. Give reload its own persistence check.

### [React relationships](../vitepress-docs/blog/react-sqlite.md "Reviewed file: react-relational.md#L48")

Readers check for a missing Ghost before learning that an inner join could hide a leftover notebook. Before the test, show what a stranded notebook would look like with the existing query, `Ghost · (empty)`. Explain why **Read notes** must fetch fresh rows after the failure.

### [Vue first query](../vitepress-docs/blog/vue-sqlite.md#L48)

The reason for `list.rows.value` arrives after the plugin and the whole component. The opening draft has disappeared from the explanation. Type a draft and choose **Read notes**. Check that the draft stays in the field and the list stays unchanged. Then show how **Save** changes the list read by `v-for`.

### [Vue relationships](../vitepress-docs/blog/vue-sqlite.md "Reviewed file: vue-relational.md#L43")

The opening warns that two arrays can drift apart. The reason the existing template still works is buried under the transaction edits. Show the old and new values of `text.body` in the same `v-for` line. Use `Coast · High tide` to introduce the SQL alias and the single query ref.

### [Angular first query](../vitepress-docs/blog/angular-sqlite.md#L9)

“A list of signals” obscures what the [template](../vitepress-docs/blog/examples/Angular.ts#L21) actually reads. Show one row appearing under the form. Explain that `list.rows()` reads a signal containing the rows. Save injection context and cleanup for the field initializer.

### [Angular relationships](../vitepress-docs/blog/angular-sqlite.md "Reviewed file: angular-relational.md#L37")

The service method, second insert and signal refresh arrive together. The gap between a committed save and a failed read is easy to miss. Mark the end of `this.sql.transaction` in [the handler](../vitepress-docs/blog/examples/Angular.ts "Reviewed file: examples/angular-pair.txt#L7"). Show what **Read notes** can safely repeat if the following refresh fails.

### [SolidJS first query](../vitepress-docs/blog/solid-sqlite.md#L46)

One paragraph covers setup, two accessor calls, the submit event and reactive effects. The question about typing has no matching exercise. Type three characters and inspect the unchanged list. Hit **Save** once. Show the one insert first, then explain `list.rows()` and `text().body` beside the two expressions.

### [SolidJS relationships](../vitepress-docs/blog/solid-sqlite.md "Reviewed file: solid-relational.md#L9")

The opening gives two notebooks the same note. The closing test puts two different notes in one notebook. Open with the same two Coast notes used in the diagram. Ask why Coast appears twice when its name is unique. Then follow notebook ID 7 into both rows.

### [Svelte first query](../vitepress-docs/blog/svelte-sqlite.md#L11)

The lead distinguishes drafts from saved rows. The demo prompt only tests a saved row. Save one phrase and type a second without saving it. Reload the example. Use the surviving phrase to explain what `$list.rows` reads.

### [Svelte relationships](../vitepress-docs/blog/svelte-sqlite.md "Reviewed file: svelte-relational.md#L37")

The article describes a refresh after commit. After a failed insert, the previous list can remain on screen without a fresh read. Show where a rejected transaction skips `list.refresh()`. Ask readers to press **Read notes** and follow the fresh data into the each block before judging rollback.

### [Next.js first query](../vitepress-docs/blog/next-sqlite.md#L40)

The prose promises a loading state. The [component](../vitepress-docs/blog/examples/React.tsx#L41) communicates it through disabled buttons. A later screenshot shows plain HTML. Describe the disabled controls a reader can see as the connection opens. On the local Next.js route, follow one saved row through Home and back to Notes.

### [Next.js relationships](../vitepress-docs/blog/next-sqlite.md "Reviewed file: next-relational.md#L49")

One numbered step tests a fresh query, reload, rollback and client navigation. The embedded React form cannot demonstrate a Next.js route change. Finish the Ghost check in the embedded form. Give the local `/notes` route a separate checkpoint for returning through `next/link`.

### [Nuxt first query](../vitepress-docs/blog/nuxt-sqlite.md#L9)

The opening asks how both environments can use local data. The plugin section later says only the browser opens the database. Ask what the server can put in the form before the browser reads a row. Show the disabled controls, then explain why both sides need the plugin.

### [Nuxt relationships](../vitepress-docs/blog/nuxt-sqlite.md "Reviewed file: nuxt-relational.md#L37")

Part two switches files through a store import. The opening question about returning to a route resurfaces at the end of a rollback test. Mark the switch to `article-books` before replacing the store. Save one pair locally, navigate away and return. Explain the fresh query on the shared plugin connection before testing failure.

## DevTools and troubleshooting

### [DevTools](../vitepress-docs/devtools.md#L25)

The screenshot already shows Sam before the reader runs the insert. A fresh practice table starts with [foo and bar](../vitepress-docs/.vitepress/theme/components/home-demo/database-work.ts#L9). Keep the store button first. Observe the starting rows, insert once, then show the screenshot and verify Sam. Offer the frame lookup here and move preferences to a separate section.

### [Debugging](../vitepress-docs/debugging.md#L38)

The reader looks for `WHERE id = ?` with `[1]`. The screenshot shows `$body`, “Hello from CDN” and `SELECT *` from a different run. The caption acknowledges the different run. Capture the exact lookup. Then change only the bound ID and show how the log explains the empty result. Keep the privacy warning before logging.

### [Troubleshooting](../vitepress-docs/troubleshooting.md#L13)

The symptom index combines a timed-out write and missing rows. These readers need different first actions. Give each symptom a row. For a timeout, stop retries and verify the row. For missing data, preserve the files and compare origins before changing storage settings.

## API reference

### [API index](../vitepress-docs/api.md#L37)

The two task tables make lookups quick. A full event watcher sits between the index and the shared parameter types. Keep the task tables and existing anchors. Offer the watcher under “Track opens and closes” after the one-line console check.

### [openDB](../vitepress-docs/api/open-db.md#L33)

The example runs `INSERT OR IGNORE` every time. Seeing Alice twice cannot prove that a previous write survived. Describe the repeatable result as an opening check. Link to the reload experiment for a second run that only reads.

### [db.exec](../vitepress-docs/api/exec.md#L39)

The opening invites scripts. The warning that a script can commit only some changes follows the example. Put the transaction choice beside “SQL script.” Keep the single insert and its `changes` result as the quick example.

### [db.query](../vitepress-docs/api/query.md#L38)

Changing one bound ID to `-1` turns Alice into an empty array. This small experiment explains the return type. Keep it. Put the two expected arrays together beside the parameter change so readers can check their code at a glance.

### [db.transaction](../vitepress-docs/api/transaction.md#L40)

The callback parameter says to use `tx`. Only the final paragraph explains why awaiting the outer connection can stall. Add the cause beside `fn` before the code. The outer connection waits for the callback to finish. Keep the separate rollback link.

### [db.export](../vitepress-docs/api/export.md#L28)

The reader reaches the streaming suggestion before learning that deleted bytes may survive in the copy. State the scope and sensitivity beside the returned `File`. Group lock, journal and memory details under “Why did export fail or block a write?”

### [db.download](../vitepress-docs/api/download.md#L9)

One paragraph combines a signature, save behavior, cancellation and transaction ordering. Put “request sent” and the browser’s role immediately below the signature. Keep the transaction prerequisite before the button. Put cancellation beside the options.

### [db.close](../vitepress-docs/api/close.md#L26)

The final `undefined` can look like lost data. The shared-connection caveat comes after the cleanup code. Specify who owns the connection before `finally`. Caption the output as removal from this window’s open list. The file remains.

### [db.onLog](../vitepress-docs/api/on-log.md#L28)

A single debug event is visible. The reader sees the unsubscribe call but never observes its effect. Keep the small example. Name the two-query unsubscribe experiment in the existing link to Debugging so the next check is easy to find.

### [db.onChange](../vitepress-docs/api/on-change.md#L32)

The callback prints “Changed.” The lack of row details and the risk of a write loop arrive after the code. Put both constraints beside the callback signature. Use the example to explain why the app chooses a read to refresh.

### [db.devTool.execute](../vitepress-docs/api/execute.md#L30)

The duplicate column labels make a good example. Live writes and partial commits are easy to miss among result limits and deadlines. Warn that writes affect the app before the example. Pair both truncation limits with `truncated`. Keep the check-before-retry instruction beside cancellation.

### [db.devTool.openCursor](../vitepress-docs/api/open-cursor.md#L47)

The final paragraph combines transfer limits, expiry and the memory cost of copying the database. Explain the snapshot cost before opening a cursor. Put “a short batch can have more rows” beside the `done` check. Save expiry and cleanup for the closing step.

### [db.devTool.getInfo](../vitepress-docs/api/get-info.md#L29)

The table separates three versions. The output shows only the migration version alongside filename and mode. Keep the table. Show how to read the installed library and engine fields together without hard-coding their changing values.

### [db.devTool.getReleases](../vitepress-docs/api/get-releases.md#L21)

The first-run result contains a single initial entry, so creation order is invisible. Label the result “Before the first migration.” Link to a two-version example and ask which entry contains the SQL that created the table.

### [db.devTool.previewSeed](../vitepress-docs/api/preview-seed.md#L22)

The update says Sam while the final read says Alice. This is a useful test of the temporary copy. Ask which name will remain before the example. Explain Alice immediately afterward. Group rejected commands under a separate limits heading.

### [db.devTool.release](../vitepress-docs/api/release.md#L22)

The shared example creates a persistent copy and then automatically rolls it back in `finally`. Readers may miss why the copy disappears. Keep the disposable database warning. Before the example, identify `dev` as the successful switch and explain that the example deliberately cleans up.

### [db.devTool.rollback](../vitepress-docs/api/rollback.md#L18)

The opening deletion warning is well placed. A committed switch followed by a cleanup error sits among invalid inputs. Retain the warning and give partial failure its own “Before retrying” check with `getInfo()` and `getReleases()`.
