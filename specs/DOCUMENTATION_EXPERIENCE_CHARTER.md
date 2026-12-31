# Web SQLite JS documentation improvement charter

**Status** — The original five milestones were implemented on 2026-12-26. The [29 December production review](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#release-decision) includes the deployed guides and a [first-use walkthrough](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#first-use-assessment). Independent human evaluation and physical device testing remain open.

**Purpose** — A developer should understand what runs in the browser, try it safely, copy a working example into a project and find the next answer without reading the entire guide.

The [developer adoption charter](DEVELOPER_ADOPTION_CHARTER.md) continues this work with product selection, illustrated tutorials and framework integrations.

## What success looks like

| Visitor task           | Proposed target                            | How to assess it                                                                                                                                  |
| ---------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Understand the product | 10 seconds on the homepage                 | Hide the page. The visitor can say where SQLite runs, whether it needs a database server and what happens on reload.                              |
| Try it                 | One clear action from the first screen     | Without instructions, add a distinct row, reload and find it again. A phone user can do this without a keyboard shortcut.                         |
| Integrate it           | 10 minutes from an existing blank Vite app | Follow only Quick Start, set headers, verify isolation and get the expected row twice. Start with dependencies available and a supported browser. |
| Find an answer         | 30 seconds per question                    | Find parameter binding, transaction rollback and a fix for missing SharedArrayBuffer by navigation or search.                                     |

Use these as proposed usability targets. Observe three developers unfamiliar with the project, record each task, elapsed time and point of confusion, and aim for at least two independent successes per task. Run the first-impression task first. Report unobserved tasks as untested. Browser automation checks correctness separately.

## Follow-up design and documentation review · 2026-12-26

These results cover the revised working tree based on `0ce7fb7`. They supersede the initial checks below for the homepage and instructional examples.

- **Playback and layout.** The four-step demo pauses on request or when it leaves the viewport. Only the demo database resets on startup. In Chromium 159, frame measurements at 320, 390, 420, 768, 992 and 1910 CSS pixels showed zero transient overflow in the demo table and zero vertical shift of the editor, file panel or next section. The practice table still scrolls with a long query result.
- **Teaching and reference.** All twelve guide pages retain their previous addresses. Checks across the homepage and twelve guides preserved 89 heading and inline anchors and found no broken internal page or section links. The two VitePress template pages are excluded from the build. [Browser checks](../vitepress-docs/scripts/check-site.ts) now run [six examples](../vitepress-docs/scripts/check-examples.ts) straight from the built pages, starting with rollback on a fresh database. The storage example reads the row written by Quick Start.
- **Illustrations.** Eight D2 diagrams explain the architecture, queries, connection lifetime, storage, transactions, schema upgrades, development rollback and isolation checks. Five use alternate layouts on narrow screens. The build can use the matching SVGs when D2 is unavailable. The deployment walkthrough shows a real local HTML response in Chromium DevTools.
- **Browser coverage.** Playwright Chromium 143 and Firefox 144 inserted a practice row and reopened it after reload. In Playwright WebKit 26.0, page isolation was enabled but OPFS was unavailable. The page showed the storage troubleshooting link, which opened the correct section. This is a check of the fallback only. Light and dark layouts, image enlargement, keyboard dismissal, video playback and focus return were also checked in Chromium.
- **Packaging.** The documentation build, `npm run docs:check`, type checks, scoped lint and formatting checks passed. Local Wrangler returned both headers and served the legacy setup link. The final Wrangler dry run scanned 142 files. No production deployment was made.

The proposed follow-up usability targets are 30 seconds to run a query, five minutes to understand CRUD and ten minutes to integrate the library. None of those timings have been measured with first-time users.

## Initial implementation evidence · 2026-12-26

The checks below cover the local changes on top of `0ce7fb7`, including a separate copy installed with `npm ci`. They do not certify a published revision.

| Area           | Result                                                                                                                                                                                                                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1             | The CDN guard rejected the three mismatched pins and accepted 2.3.0. In a blank Vite project with the published package, all 14 complete modules from the README and guides ran twice, including the paired commit and rollback examples.                                                                             |
| M2             | The initial missing-header failure linked to the correct guide. With the documented Vite settings the app reported isolation and returned Alice on both loads. The site shares [one code block](../vitepress-docs/.vitepress/theme/components/home-demo/FirstQuery.md) between the homepage and Quick Start.          |
| M3             | Chromium 159 verified playback and practice separation, a switch with an outstanding worker request, ID 3 retention, cancellation, reset scope, empty results, different columns, reload, returning from the guide and an OPFS download. The downloaded file was opened independently and contained the inserted row. |
| M4             | Checked all 41 original guide heading IDs and internal links on the built pages. Confirmed four search destinations, mobile search, service worker reloads, both header-link forms, CDN execution and both HTTP headers with local Wrangler.                                                                          |
| M5             | Checked the built homepage and guide at 390, 768, 1440 and 1600 CSS pixels in both themes. Verified video loading on demand, playback, Escape and focus return. Tested simulated touch and reduced motion.                                                                                                            |
| Release checks | `npm run typecheck`, scoped TypeScript, ESLint and Prettier checks, `npm run docs:check` and `npm run docs:deploy:cloudflare -- --dry-run` passed. Wrangler scanned 133 static files.                                                                                                                                 |

One early browser run reported a null style reference during navigation. It did not recur in 24 rapid guide/home round trips or the subsequent built-site checks. The browser check still fails on uncaught page errors.

**Initial limits** — The first round used Chromium and simulated touch. It did not include participant timings or physical devices.

## Scope and feasibility

Keep the English site, VitePress default theme, Vue components, CodeMirror, static hosting, existing video and hand-drawn visual identity. Use the public library as shipped. No library API changes, new backend, search account, general-purpose SQL IDE, JavaScript execution sandbox or hosting migration are needed.

The baseline is the working tree based on `0ce7fb7`, including the staged Cloudflare deployment files. The earlier site review and the following isolated checks inform this plan.

| Evidence                                                                                                                                                                                                                                                                                      | Decision                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| npm listed `web-sqlite-js@2.3.0`. Chromium 159 loaded its jsDelivr module from a temporary localhost page with the production isolation headers. A parameterized insert survived reload. A deliberately failed transaction left both tables unchanged. Repeating the insert produced one row. | Use 2.3.0 as the first verified CDN candidate. Run the actual published snippets again after editing. This test used a small separate example.                  |
| A temporary copy of the site built with VitePress 1.6.4 and `search: { provider: "local" }`. In Chromium the first hits for `db.query`, `SharedArrayBuffer`, `transaction` and `Migrations` were the corresponding API, compatibility, transaction and migration sections.                    | Enable built-in local search and retest ranking after the pages move. The experiment preceded the repository change.                                            |
| [The library error link](../src/config/config.ts) targets `/getting-started.html#setup-http-headers`. The compatibility page also uses the extensionless URL.                                                                                                                                 | Keep both path forms and the exact heading ID even when moving detailed guides. Support published clients without requiring a package update.                   |
| [HomePage.vue](../vitepress-docs/.vitepress/theme/components/HomePage.vue) automatically writes and deletes `users.id = 3` in `local-demo`. It starts playback after loading rows without first refreshing the file panel. [openDB](../src/main.ts) checks duplicate opens.                   | Separate playback from practice before advertising persistence. Test startup, cancellation and navigation using a real browser. M3 implements these safeguards. |

## Delivery plan

Estimates are engineering days for one contributor familiar with the repository, including local checks. They exclude recruiting participants, external review and waiting for access to physical devices. Re-estimate after M1 and the M3 isolation test. Each milestone can be reviewed and released separately.

| Milestone                             | Priority | Depends on | Estimate | Deliverable                                                        |
| ------------------------------------- | -------- | ---------- | -------- | ------------------------------------------------------------------ |
| M1. Trustworthy examples              | P0       | —          | 1–1.5    | Safe startup, correct code and one verified CDN version            |
| M2. First visit and first query       | P0       | M1         | 1–1.5    | Clear homepage and a complete Quick Start                          |
| M3. Safe interactive demo             | P1       | M2         | 2–3      | Playback, practice, persistence and touch controls                 |
| M4. Find answers                      | P1       | M2         | 1.5–2.5  | Task-based navigation, search, deployment guides and API reference |
| M5. Explain capabilities and evaluate | P2       | M3, M4     | 1–1.5    | Linked feature explanations, DevTools and final review             |

The first useful release is M1 + M2 in **2–3 days**. The whole proposal is **6.5–10 days**. M3 and M4 can proceed independently after M2. Keep homepage edits in M3 and guide navigation edits in M4 until integration.

### M1 — Make examples dependable

**Files** — [HomePage.vue](../vitepress-docs/.vitepress/theme/components/HomePage.vue), [SqlConsole.vue](../vitepress-docs/.vitepress/theme/components/home-demo/SqlConsole.vue), [Getting Started](../vitepress-docs/getting-started.md), [README](../README.md), [CDN sample](../samples/cdn.html), [browser compatibility](../vitepress-docs/browser-compatibility.md).

- [x] Protect a practice row at ID 3. Start practice with a read-only `SELECT * FROM users ORDER BY id` preset. M3 keeps automatic playback in its own database. Seed only a newly created example table. Keep manual controls and the video accessible. Refresh the file panel after opening the database.
- [x] Inventory complete samples versus fragments. Give every complete sample imports, schema setup, deterministic output and cleanup. Label fragments with prerequisites. Add the missing `notes.id`, create `logs` before the transaction and fix the README debug image target. Align filenames with their comments.
- [x] Replace the three different CDN pins (1.0.9, 2.1.0 and 2.2.0) with the verified package version in prose and executable imports. Add a small check covering all three files that fails on differing pins. On release, verify npm availability and the CDN import before bumping examples. A development version in `package.json` alone is insufficient.
- [x] Resolve the Firefox 113/114 discrepancy against actual feature requirements. Distinguish tested combinations from recommendations. Explain secure context, isolation and OPFS separately. Avoid an unverified minimum-version guarantee.
- [x] **Accept when** the exact full examples run in a clean browser context and on reopen. Verify the expected rows, no duplicate seed, a successful commit, and no partial change on an intentional failure. Revisit the homepage with a marked row at ID 3 and again with an intentionally empty table. Neither should change automatically. Temporarily change one pin to prove the consistency check fails. Verify affected README links.

### M2 — Explain the product and get to the first row

**Files** — [HeroHeader.vue](../vitepress-docs/.vitepress/theme/components/home-demo/HeroHeader.vue), [HomePage.vue](../vitepress-docs/.vitepress/theme/components/HomePage.vue), [custom.css](../vitepress-docs/.vitepress/theme/custom.css), `vitepress-docs/getting-started.md` and focused guide pages under `vitepress-docs/`.

- [x] Keep the paper background, sketch borders, product lettering and diagram. Use sans serif for explanatory text and monospace for code. Lead with **SQLite in your browser.** Follow with “Run SQL without a database server. Your data stays in this browser across page reloads.” Explain that clearing site storage can remove it. Avoid promises of permanent retention, sync or offline availability of the whole app.
- [x] Show a copyable `npm install web-sqlite-js`, **Get Started** and an in-page **Try it live** action for protected practice. Label the existing video **Watch video**. Keep GitHub and the extension reachable.
- [x] Show a short copyable JavaScript example using `openDB`, `exec`, a bound parameter and `query`, with expected output and a nearby isolation link. Use the same `users(id, username, email)` shape as the interactive example. Use a separate quick-start database with deterministic seed data. Label expected output distinctly from live results.
- [x] Make Quick Start a five-step path. Install → configure the selected environment → verify `window.crossOriginIsolated` → run a complete example → compare output and reopen. Default to Vite, keep npm alternatives and CDN accessible, and link to the configuration fix when isolation is false. Keep `#setup-http-headers` at the configuration step. Move advanced content to linked sections or pages without dropping existing topics or bookmarks.
- [x] **Accept when** a clean Vite app works with the copied code and documented headers, fails with useful guidance when headers are absent, then works after correction. Follow the literal error URL. Confirm both homepage actions reach their advertised targets on desktop and mobile. Check first impressions separately with participants.

### M3 — Let visitors prove persistence safely

**Files** — `vitepress-docs/.vitepress/theme/components/HomePage.vue` and `home-demo/{HeroHeader,SqlConsole,ResultTable,OpfsExplorer,WorkerConnector,StraightConnector,BezierCurve}.vue` as needed. Keep connection and playback ownership in the parent.

- [x] Extend the M1 regression check to cover full playback. Keep existing `local-demo` data for practice and use a distinct demo-only database for automated writes. Never automatically reset existing practice data or seed a deliberately emptied table on reopen. Keep the displayed file, current connection and table aligned.
- [x] Expose **Auto Demo** and **Try it live**. Manual interaction stops playback, cancels pending typing and delayed executions, and waits for in-flight work before switching. Capture SQL at execution time so background animation cannot run a visitor's edits. Close the old connection on switch or unmount, including late initialization. Preserve practice mode on reload. Do not steal focus or start motion for users who request reduced motion.
- [x] Show opening, ready and failure states. Extend the M1 refresh via the existing `OpfsExplorer.refresh()` to cover initial playback, switches and executions. Avoid stale metadata on switches. Distinguish unavailable OPFS, metadata failure and an empty result. Keep the guide accessible if the demo cannot run.
- [x] Offer a guided insert → inspect → reload → inspect path. Reset requires confirmation naming the practice `users` table and affects only that example table. Never clear origin storage, other tables or unrelated databases. Use test data only. Keep the existing insert, update, delete and download actions.
- [x] Put a native **Run SQL** button beside the desktop shortcut. Retain Ctrl/Cmd+Enter, use monospace in CodeMirror, and place results directly below the editor on phones. Simplify connectors where they obscure results. Preserve the animated users layout, and use a plain result table for differently shaped SELECT rows, including `SELECT COUNT(*) AS total FROM users`. Handle zero rows and SQL errors explicitly. Keep the JS illustration copy-only.
- [x] **Accept when** an ID 3 marker survives a full playback cycle, a real reload and a guide → home round trip. Switch while typing, during the execution delay and during a query. Confirm no duplicate-open error or background write to practice, correct initial file information before the first automatic SQL, and no writes on cancelled reset. Confirm a second table and unrelated database survive reset. Run the flow by keyboard and touch.

### M4 — Make the next answer easy to find

**Files** — [VitePress config](../vitepress-docs/.vitepress/config.ts), [PWA config](../vitepress-docs/.vitepress/pwa.ts) only if needed, `vitepress-docs/*.md` and [DB contracts](../src/types/DB.ts) as reference.

- [x] Use **Guide**, **API Reference**, **Examples**, **DevTools**, search and GitHub in navigation. Rename **Releases** to **Database Migrations** in the UI. Retain `/releases` and the `releases` option. Use a compact sidebar grouped by task. Short topics can share a page.

| Group      | Content and destinations                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Start      | Product overview, Quick Start, browser compatibility, npm and CDN                                                                                                              |
| Essentials | Open/close, execute, query, positional and named parameters, transactions                                                                                                      |
| Advanced   | Persistence and its limits, migrations, debugging, logging, DevTools extension                                                                                                 |
| Deployment | One header guide with Vite, Next.js, Cloudflare static `_headers`, Nginx, Express and Webpack. Route React/Vue readers by build tool. Show how to verify the returned headers. |
| Reference  | Preserve `/api` with directly linkable entries and a method index                                                                                                              |
| Resources  | Real examples, troubleshooting and FAQ covering isolation, unavailable storage, duplicate opens, missing data and migrations                                                   |

- [x] Use consecutive heading levels, short paragraphs, language-tagged copyable blocks, parameter tables and examples paired with expected results. Keep code and tables scrollable within the article. Leave small in-place links at retired anchors, especially debugging, transactions and logging.
- [x] Document `openDB`, `exec`, `query<T>`, `transaction`, `close`, `onLog`, `devTool.release` and `devTool.rollback` consistently. Include purpose, exact signature, parameters, return value, example, errors and related links. Verify synchronous log unsubscribe, transaction callback results, local validation and worker failures. Distinguish the browser extension from the library's dev-version helpers.
- [x] Turn on local search. Exclude the VitePress starter content in `api-examples.md` and `markdown-examples.md` from results or replace it with tested product examples. Preserve `/examples/cdn.html` as the deployment script's static sample.
- [x] **Accept when** all four probe searches lead to relevant sections in the first three results, keyboard and mobile navigation work, previous guide/API anchors remain useful and the build has no dead internal links. Verify final page headings and fragments after a direct load and a reload with the service worker in control. A successful HTTP status alone can hide a homepage fallback.

### M5 — Connect features to reasons to use them

**Files** — `HomePage.vue`, `home-demo/TechStackFooter.vue`, existing video and extension artwork in `vitepress-docs/public/`, and the corresponding guides.

- [x] Below the live demo, link six short benefits to working examples or guides. Cover SQLite, local persistence, worker execution, transactions, migrations and DevTools. Mention TypeScript, bound parameters and SQL logs in context. Keep the first screen focused on the two primary actions.
- [x] Explain the path from JavaScript through the Worker and SQLite WASM to OPFS with the existing diagram. Present the extension separately with a screenshot, description, verified store link and video. End with a Quick Start link.
- [x] **Accept when** each benefit reaches useful documentation, the video can be opened and dismissed by keyboard, light and dark themes remain readable, and the user tasks above have recorded results or explicit outstanding checks. Avoid loading the full video on initial page load.

### Outstanding acceptance

- [ ] Observe the four tasks with three first-time users and record the results.
- [ ] Verify touch interactions on a physical device when available.
- [ ] After release authorization, verify the deployed revision and production URLs.

## Verification and release

1. From a clean checkout use `npm ci`, then `npm run build` before `npm run docs:build`. The homepage imports the root library distribution. For Cloudflare packaging use `npm run docs:deploy:cloudflare -- --dry-run`, which also copies the CDN sample.
2. Preview the packaged files from `vitepress-docs/` with `npx wrangler@4.155.0 dev --local`. Verify `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp` and `crossOriginIsolated === true`. The development and preview servers use the same pair of headers. Confirm the static host applies its own rules.
3. Run `npm run docs:check` with Playwright against the built site for reproducible checks of startup, navigation, reload, reset scope and search. Test 390, 768, 1440 and 1600 px widths, both themes, visible keyboard focus, reduced motion and no page-level horizontal overflow. Include an actual touch-device check when available and identify viewport simulations separately.
4. For each milestone record the revision, tested browser, commands, results, outstanding issues and before/after screenshots for changed views. Keep a previous working static build available. The configured main-branch deploy runs independently of tests, so verify before merging. Do not publish a candidate that changes practice data unexpectedly, breaks the library error link or fails the first-run example.
5. After an authorized release, smoke-test the domain, headers, guide deep links, search and the static CDN example in fresh and returning sessions. If a regression occurs, restore the prior site revision with compatible practice-data handling. Never roll back to automatic writes on an existing practice database or use site-data deletion as recovery.
