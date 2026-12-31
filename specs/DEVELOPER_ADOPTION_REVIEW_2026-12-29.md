# Web SQLite Phase 1 engineering review

**29 December 2026 · Beta published and site verified**

[Release decision](#release-decision) · [First-use assessment](#first-use-assessment) · [Production guide](https://web-sqlite-js.wuchuheng.com/frameworks/#adapters)

The maintainer authorized R2, D3 and both site checks under R3, and requested a self-assessment for D4. The original field study is still unobserved. The local results below document the checks leading up to publication.

Scope follows the [charter](DEVELOPER_ADOPTION_CHARTER.md) and [milestone register](DEVELOPER_ADOPTION_MILESTONES.md#milestone-register). Codex implemented and ran the checks below. The maintainer retains technical sign-off and release authority. There was no committed delivery date.

## Tested revisions

| Scope                                               | Git commit                                 | Interpretation                                                                                                          |
| --------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Published core, npm `latest` and local tag `v2.6.1` | `0baaa5abdd8e8c0ff789c16b6fd4e0af7b32019b` | Public dependency used by the site                                                                                      |
| Starting checkout                                   | `43711b9699bcd6b5befd6383af4e19b35ae4fc70` | Main before the implementation                                                                                          |
| Shared implementation                               | `94641f42c88b969ce0053e80663beea7a79b0a08` | Library, test consumers and the first complete guides                                                                   |
| Superseded beta                                     | `d58be1c2619afd83397020d0d4586ae008b49e93` | Separate version and README commit on the shared implementation                                                         |
| Site content                                        | `2b954e7db7b19d956f4d2374ebb1509bd79096ea` | Shorter mobile tables and explicit Next.js and Nuxt navigation                                                          |
| Site verification                                   | `05a3b421b2f6c8c142f9b9281608fe1c05b32949` | Same site content. Accept both Cloudflare and Vite preview URLs in the test and prefer the npm cache in chapter checks. |
| Rechecked shared implementation                     | `0e0b3952e1927dcf77d8b005b73b636a9f1deae8` | Same site inputs, two framework fixes and expanded consumer tests                                                       |
| Superseded second beta                              | `8087654780180bce5e30ba5505c2cabe304f811b` | Version and beta README on the rechecked implementation                                                                 |
| Site upgrade rehearsal                              | `38c106e09b4435fbad64c107babb647c160fcf54` | Same site input as the rechecked implementation                                                                         |
| Svelte subscriber fix                               | `691ede42da6e451f03ba6844564d932b95bbff2e` | Protect Svelte's shared notification queue and check the second subscriber                                              |
| R1 and R2 beta                                      | `43dcb893cc595b560d56d878dd98abb9efd4ddde` | Version 2.7.0-beta.1 and the matching README                                                                            |

**Use only the archive built from `43dcb89`.** Two local builds of 2.7.0-beta.0 were superseded. Neither was published.

- `d58be1c` passed its original tests. Subsequent tests caught a mutable iframe byte buffer and a write that could report a listener exception as a database failure. See `recheck/iframe-before.log` and `recheck/observer-before.log`.
- `8087654` fixed both issues at the shared state layer. A new [Svelte test](../tests/frameworks/svelte.ts) then exposed a separate issue. A subscriber throwing inside Svelte's notification queue stopped a second subscriber after the initial `false`. The adapter now catches the exception before it reaches the queue. The second subscriber receives `false → true → false` and later selections update normally. See `current-audit/svelte-before.log`, `current-audit/svelte-after.log` and the installed Svelte run in `current-audit/check.log`.

The main checkout retains its original version. The site uses the published core. Its original verification on `05a3b42` included a full local package check for regression testing only (see `checked-package.log`). The recheck on `0e0b395` confirmed identical documentation inputs, a clean production build, the site checks with real CDN traffic, and the revised README exercise against the published package. See `recheck/docs-build.log`, `recheck/docs-check.log` and `recheck/published.log`. The beta changes only the README and package version files relative to `691ede4`. The npm release is tied to `43dcb89`.

Use the local branch `review/adoption-beta.1` to reproduce the package, and `7a2fd10` for the deployed site. Run the checks from clean checkouts. The original logs, traces, route inventory and screenshots are stored locally under `tmp/adoption/`. These ignored artifacts are separate from Git. See `current-audit/REPRODUCE.md` in the evidence archive for the build and browser checks. The test environment was Linux, Node 22.20.0, npm 10.9.3, Chromium 143.0.7499.4 and D2 v0.11.0.

## Documentation

**D1 · Local pass.** In a fresh npm project, the latest tag, installed package and site pin all resolved to 2.6.1. The registry and installation integrity matched. Run `npx tsx scripts/check-published.ts` on the site revision. The [README](../README.md) module printed `[{"body":"High tide"}]`, closed the handle and returned the same row after reloading with both writes removed. The real [jsDelivr module](https://cdn.jsdelivr.net/npm/web-sqlite-js@2.6.1/dist/index.js) passed the same test after a transient network failure. The [selection guide](../vitepress-docs/why.md) dates and links the comparisons. See `checked-published.log`. The revised README shipped in the beta. The stable archive did not change.

**D2 · Local pass.** Ran `npm ci`, `npm run docs:build` and `npm run docs:check`. The build regenerated the checked-in diagrams without a Git diff. Verification covered the nine setup choices, search, keyboard controls, example output, downloads, storage isolation, reset and practice data. The new SolidJS Quick Start was also extracted from the rendered page and bundled with Vite and Solid. It returned the Alice row and closed on both loads. See `solid-start.log`, `final-build.log` and `checked-docs.log`.

- Wrangler 4.155.0 dry run read 318 assets. On its local origin `http://127.0.0.1:19137`, Chromium checked 61 sitemap pages, 438 distinct internal links and 113 legacy anchors. Five generated tab control IDs were excluded. The two header help URLs work. The practice link starts the interactive mode and its active database reported library 2.6.1 and SQLite 3.55.0. See `routes.json`, `final-routes.log` and `final-dry.log`.
- The homepage link opened Field notes. A fresh context saved `Tide 5f51d4f6-89a9-43cb-828c-4a3ca99cd171`, marked it complete, added an open note, reloaded the page and filtered the list. Node SQLite independently read the downloaded file, verified both rows and returned `ok` for the integrity check. The first Wrangler run exposed a test that required an HTML suffix. The corrected check accepts both addresses. The CDN sample returned `Hello from CDN` twice. All five labs passed with real jsDelivr traffic. See `checked-cdn.log` and `final-traces/articles-cdn.zip`.
- The 31 Blog, Tutorials and Frameworks pages were checked at 390 and 1280 CSS pixels in light and dark themes with reduced motion. The six diagram pairs and screenshots were decoded and enlarged, with Enter, Escape and focus return tested across 48 combinations. See `checked-visual.log` and `screens/`. The later first-use exercise adds Firefox. Physical devices remain untested.

**Returning visitor rehearsal.** A fresh Chromium profile on one loopback origin ran the build from `43711b9`. The Playground inserted one unique username, then read it after reload. The test switched the served files to `38c106e`, requested a service worker update, observed a controller change and checked the same row before and after navigation. The updated worker served the three new sections, the React relational article, the query reference and the old header link. Search found the new reference. Both practice sessions reported library 2.6.1. No site data was cleared. This exercise checks a local upgrade with an explicit update request. The production upgrade is recorded under [R3](#release-decision). See `current-audit/upgrade.log`, `current-audit/upgrade.zip`, `current-audit/routes.log` and `current-audit/solid-start.log`. The later Svelte fix did not change any site inputs.

**D3 · Core examples only.** The following URLs are relative to the reviewed site. Each article used web-sqlite-js 2.6.1. All eight first-query and eight relational exercises ran in Chromium. A clean profile saved a distinct marker and read it on reload. The relational exercise joined a notebook to two notes, failed the second write in another transaction and checked for an orphan notebook. The browser connection was released. The server-rendered examples also covered hydration, navigation away and return. Run `npx tsx vitepress-docs/scripts/check-chapters.ts` for the seven framework builds and `CHECK_REAL_CDN=1 npm run docs:check` for native pages. See `checked-chapters.log`, `checked-chapters/` and `checked-cdn.log`.

| Environment | First query            | Relational app             | Local result |
| ----------- | ---------------------- | -------------------------- | ------------ |
| Native CDN  | `/blog/cdn-sqlite`     | `/blog/cdn-relational`     | Both passed  |
| React       | `/blog/react-sqlite`   | `/blog/react-relational`   | Both passed  |
| Vue 3       | `/blog/vue-sqlite`     | `/blog/vue-relational`     | Both passed  |
| Angular     | `/blog/angular-sqlite` | `/blog/angular-relational` | Both passed  |
| SolidJS     | `/blog/solid-sqlite`   | `/blog/solid-relational`   | Both passed  |
| Svelte      | `/blog/svelte-sqlite`  | `/blog/svelte-relational`  | Both passed  |
| Next.js     | `/blog/next-sqlite`    | `/blog/next-relational`    | Both passed  |
| Nuxt        | `/blog/nuxt-sqlite`    | `/blog/nuxt-relational`    | Both passed  |

The [reload experiment](../vitepress-docs/blog/sqlite-after-reload.md) is separate. [Field notes](../vitepress-docs/tutorials/notes.md), [the to-do project](../vitepress-docs/tutorials/todos.md) and [Snapshot lab](../vitepress-docs/tutorials/backup.md) passed the [browser exercises](../vitepress-docs/scripts/check-articles.ts). Restore remains outside this scope.

## Frameworks and archive

**F0 · Implemented contract.** See [API decisions and tested versions](DEVELOPER_ADOPTION_CHARTER.md#candidate-behavior-and-compatibility). Manual refresh rejects on failure and retains the prior result. The latest request controls the displayed state. Each explicit write runs once. The adapters expose list, first row, execute and transaction operations. No live subscription was added.

**F1–F5 · Local pass.** The [shared state tests](../tests/e2e/framework-state.e2e.test.ts) and [read guards](../tests/e2e/adapter-reads.e2e.test.ts) exercised a real Worker. The [installed applications](../tests/frameworks) ran the common notes workflow. Each consumer used its own fresh Chromium context and UUID on `http://127.0.0.1/`. The same context read the marker after a full reload without another insert. The exact markers are in `current-audit/check.log` and `current-audit/ssr.log`.

| Case | Observation                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1   | Missing setup identified the required provider or plugin and started zero Workers. An invalid migration rejected a waiting action. Disposing an interrupted open rejected its waiting write. A replacement opened with zero insert dispatches. Removing a child stopped its reads and left the editor usable.                                                                                                                     |
| C2   | Each of the six base adapter runs rejected seven inputs on mount and refresh, including a write with RETURNING, two scripts, a PRAGMA, ATTACH, BEGIN and an embedded NUL. The read guard was removed after each request. Ordinary core writes and `db.query` with `RETURNING` still worked.                                                                                                                                       |
| C3   | Startup returned undefined, then an empty array and null. A changed selection updated the detail. Each of the six base adapter runs held two Worker requests and discarded the obsolete ID before showing the latest detail. Repeated equal bindings caused zero extra requests.                                                                                                                                                  |
| C4   | One insert left the list and detail at one read each. A failed list refresh retained prior rows. A successful retry brought the list to three reads with the detail and insert counts still at one.                                                                                                                                                                                                                               |
| C5   | Named and positional bindings, quotes, signed 64-bit integer values and bytes survived transport. The shared tests captured parameters before loading listeners could change them and verified an iframe subarray and buffer as `0203` and `010203` after mutation.                                                                                                                                                               |
| C6   | Changing selection mid-save kept both writes on the original ID. A second audit insert failed and rolled back the edit. A successful callback returned the target ID.                                                                                                                                                                                                                                                             |
| C7   | An independent action remained usable after a rejection. Retry cleared the affected error. Disposal during a delayed refresh suppressed the late result. An exception from a loading listener left one committed row, a resolved action and the other listener active. The installed scenario recorded four list reads, six detail reads and three insert attempts, including one deliberate duplicate, before the disposal test. |

| Milestone | Tested version                   | Additional evidence                                                                 |
| --------- | -------------------------------- | ----------------------------------------------------------------------------------- |
| F2        | React 18.3.1 and 19.2.5          | Strict Mode replay, stable `exec` identity, hide and restore via Activity on 19.2.5 |
| F3        | Vue 3.5.26                       | Plugin, root and child, destructured refs, reactive bindings and disposal           |
| F4        | Angular 21.2.28                  | Angular compiler, required signal input, component teardown and injector cleanup    |
| F5        | SolidJS 1.9.12                   | Context, accessors and owner cleanup                                                |
| F5        | Svelte 5.63.0                    | Readable stores, changing bindings and component destruction                        |
| F5        | Next.js 16.1.6 with React 19.2.5 | Production build, server render, hydration, persistence and route disposal          |
| F5        | Nuxt 4.4.8 with Vue 3.5.39       | Production build, server render, hydration, persistence and route disposal          |

Both server-rendered apps also exercised all four operations. Dropping a view forced the read after a committed insert to fail. Recreating the view and retrying the read produced exactly one note. A transaction updated the note and wrote one audit row. Repeating the edit violated a unique constraint and the original edit survived rollback, navigation and a full reload. The full C1–C7 scenarios run in the base adapters. The Next.js and Nuxt fixtures cover the additional server and route lifecycle.

**R1 · Local pass.** From the beta commit run `npm ci`, `npm run package:check` and `node scripts/check-ssr-consumers.mjs tmp/release/web-sqlite-js-2.7.0-beta.1.tgz`. The clean checkout passed lint, format, types, 104 unit tests, 129 Chromium tests, native installation without framework peers, six adapter installations, SSR and download integrity. The pre-upload path now checks the actual archive against the same six consumers. See `current-audit/ci.log`, `current-audit/check.log`, `current-audit/ssr.log` and the eight Playwright traces under `candidate/`.

- The retained archive `tmp/adoption/candidate/web-sqlite-js-2.7.0-beta.1.tgz` contains 453,873 bytes. Its SHA-512 integrity is `sha512-Czc5wm1/qBbi7tx0HD4Ho8IL7/Ur9b5Ehvc0L6ZorETwAqaG8p5YYGyFYXtz3b2HkKNxUh8lQnG4IgiYp7jhJw==`.
- Native `dist/index.js` remains a single browser module. The published 2.6.1 file measures 687,021 bytes raw and 438,074 with Node gzip. The same-version development build measures 687,428 and 438,173. The beta measures 687,435 and 438,179. The additional code enforces the SQLite read guard and the beta embeds a longer version string. The framework code is outside the native module. These sizes describe files on disk. Transfer sizes depend on the host.

## Download baseline before deployment

The [daily Web SQLite counts](https://api.npmjs.org/downloads/range/2026-09-07:2026-12-27/web-sqlite-js) and [SQLite WASM counts](https://api.npmjs.org/downloads/range/2026-09-07:2026-12-27/@sqlite.org%2Fsqlite-wasm) cover 112 days ending on 27 December 2026. We checked the release timestamps for [Web SQLite](https://registry.npmjs.org/web-sqlite-js) and [SQLite WASM](https://registry.npmjs.org/@sqlite.org%2Fsqlite-wasm), including prereleases. We selected the most recent four complete Monday–Sunday UTC weeks when neither package published a version.

| Week starting in 2026 | web-sqlite-js | @sqlite.org/sqlite-wasm |
| --------------------- | ------------: | ----------------------: |
| 16 November           |            40 |               1,467,605 |
| 23 November           |            11 |               1,414,746 |
| 30 November           |            57 |               1,602,049 |
| 14 December           |           128 |               1,771,064 |
| Total                 |           236 |               6,255,464 |

Run `node weekly.mjs` in the evidence folder `recheck/baseline/` to reproduce the selection from the saved responses. The weeks starting 7 and 21 December had releases. The comparison provides context only. These counts include indirect installations and cannot establish the number of developers, the cause of the gap or the effect of these changes. The launch-day recalculation confirmed both totals in `release/final/baseline/weekly.txt`. Four comparable weeks after launch are still required to compare downloads.

## Release decision

**R2 passed.** The [release commit](https://github.com/wuchuheng/web-sqlite-js/tree/v2.7.0-beta.1), release branch, npm `gitHead` and tag `v2.7.0-beta.1` resolve to `43dcb893cc595b560d56d878dd98abb9efd4ddde`. [GitHub Actions](https://github.com/wuchuheng/web-sqlite-js/actions/runs/52466456142) passed. The [registry](https://registry.npmjs.org/web-sqlite-js/2.7.0-beta.1) recorded 06:52:30 UTC. The downloaded tarball matches the retained R1 bytes and integrity above. A fresh `web-sqlite-js@beta` install and the [jsDelivr module](https://cdn.jsdelivr.net/npm/web-sqlite-js@2.7.0-beta.1/dist/index.js) both returned `[{"body":"High tide"}]` before and after reload without a second insert. The CDN file matches the native archive entry. The `latest` channel stayed on 2.6.1.

The original beta command ran on a stable 2.6.1 checkout and stopped before upload. The [release guide](../agent-docs/06-implementation/04-release-and-rollback.md) and error message now explain how to select a release commit. A later noninteractive authentication attempt left the version available. That rebuild had different file modes, so the operator verified absence on npm and published the exact retained R1 archive with interactive authentication and the beta tag. The release verification command then verified the package and pushed the tag. Do not repeat publication.

**D3 passed.** [Blog](https://web-sqlite-js.wuchuheng.com/blog/) contains the reload experiment and 16 articles. The two examples for each of seven frameworks and the two native CDN examples passed. [Tutorials](https://web-sqlite-js.wuchuheng.com/tutorials/) contains three projects. All five interactive labs passed again on the final origin, including real CDN traffic and an independent integrity check of the downloaded database. The two deployments have identical article and tutorial sources.

**R3 passed.** Both deployments used Wrangler 4.155.0 from clean local commits. Each reached 100% traffic in turn. The three section roots had returned HTTP 404 on the previous Cloudflare version `e11c16a1-6461-4bff-9656-5cd75f3f3103`.

| UTC on 29 December       | Site commit                                | Cloudflare deployment                  | Version                                |
| ------------------------ | ------------------------------------------ | -------------------------------------- | -------------------------------------- |
| 06:48:40 · Core site     | `5868aa474148c74165d412c9baa2dfb0b0571343` | `dc6c4cd7-123b-4659-bd33-c4f947e66b78` | `76c36bdb-0feb-42cd-b653-d172200c935a` |
| 07:02:06 · Adapter guide | `7a2fd10db3b4bc110141e32c41874593e2616c30` | `9ceba258-559d-4235-93cf-5c7a118777e9` | `7b48416c-42a5-4641-848e-8b8aa4c33eb2` |

- All 61 sitemap pages returned HTTP 200 with the expected canonical and both isolation headers. The final check found zero broken destinations across 443 distinct internal links and 113 legacy anchors. All 68 responses compared byte for byte with the build matched, covering those pages, five labs, the service worker and the sitemap. The live Playground reported 2.6.1.
- The same Chromium profile retained one copy of the original practice row across both updates. The first switch passed immediately after an explicit worker update. During the second, the open tab still received the old Frameworks HTML at 07:02:19 UTC. The new page entered the worker cache at 07:02:35. The first assertion timed out waiting for the already loaded document to change. Reopening in that profile verified the new guide, search for `useQuery`, old links and the original row. A separate replay using both builds and a controller change event also passed. An open tab can require a reload after the update finishes. Preserve browser storage.
- The deployment was direct. `main` remained at `43711b9`. The local `review/adoption-report` branch preserves the deployed source and this record. A push to `main` triggers its own deployment. Include the reviewed site changes before that push to avoid reverting them.

## First-use assessment

**D4 self-assessment completed.** The maintainer delegated the walkthrough to Codex. Three independent AI readings used home screenshots at first paint and ten seconds. The scripted checks below ran on the final production origin or used examples copied from that origin into disposable apps. Times measure the automated runs. They cannot establish the proposed human time targets.

| Profile                                 | Add a row / reload (ms) | Blank Vite through read-only reload (ms) | Binding / rollback / SharedArrayBuffer search (ms) |
| --------------------------------------- | ----------------------- | ---------------------------------------- | -------------------------------------------------- |
| Chromium 143, 1440 × 900                | 2342 / 1921             | 3741                                     | 3614 / 3073 / 3090                                 |
| Chromium 143, 390 × 844, emulated touch | 1705 / 3443             | 3742                                     | 2580 / 2051 / 1980                                 |
| Firefox 144, 1024 × 768                 | 3550 / 2748             | 3934                                     | 3192 / 2637 / 2619                                 |

- **First impression.** All three readings identified browser-local storage and persistence. They inferred local operation from the demo. Hosting requirements were unclear. Two picked Try it live. The desktop reading considered Run SQL first and was unsure which control allowed editing.
- **Practice and setup.** All three profiles used Try it live, saved a unique row and found exactly one copy on reload. The touch run used no keyboard shortcut. A blank Vite app used the rendered Quick Start configuration and unversioned installation. All three profiles confirmed isolation and read Alice again after removing both writes. All nine searches reached their target. Results ranked first for binding and rollback and second for SharedArrayBuffer.
- **Framework discovery.** The first site lacked a route from the stable examples to the newly released APIs. Added [the optional beta guide](https://web-sqlite-js.wuchuheng.com/frameworks/#adapters), links from seven framework chapters, peer ranges and a search check. Kept the Playground, Quick Start and core articles on 2.6.1. Checked the guide at 390 and 1280 pixels in both themes with reduced motion and keyboard navigation.
- **Recovery.** Ran the rendered examples with the published npm package. All five adapters returned an empty list and null, inserted once, rolled back an invalid pair and committed a valid pair. The test temporarily renamed the table after a successful write. Both reads failed, prior results stayed visible and the database contained one new note. Restoring the table and retrying only the reads showed exactly one new note after reload. App start through that assertion took 703 ms in React, 598 in Vue, 569 in SolidJS, 1079 in Angular and 696 in Svelte. Next.js and Nuxt have separate archive tests above.
- **Decision.** Keep the verified guide and explicit refresh model. Defer further homepage changes until observing how first-time visitors choose between Try it live and Run SQL. No external recruitment, posts or physical phone tests took place. No independent developer has completed the [field observation sheet](DEVELOPER_ADOPTION_MILESTONES.md#observation-sheet). Referral lift, external adoption and four post-launch non-release weeks are unknown.

## Evidence

The local `tmp/adoption/acceptance.zip` records the pre-release checks. Its companion `tmp/adoption/release-results.zip` contains the latest report and the following release records under `release/`.

| Verification | Files                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1 and R2    | `check.log`, `ssr.log`, `published.json`, `published/`, `dist-tags.json`, `tag-confirmation.log`, `package-verify.log`, `npm-cdn.log`, `ci-github.json`                                                                |
| D3 and R3    | `chapters.log`, `chapters/`, `upgrade-live.log`, `final/deployment.json`, `final/routes.json`, `final/deployed-files.json`, `final/labs.log`, `final/upgrade-guide.log`, `final/return.log`, `final/upgrade-local.log` |
| D4           | `live/home-*.png`, `final/walk.log`, `final/integration.log`, `final/live/`, `final/guide-recheck.log`, `final/guide/`, `final/baseline/`                                                                              |
