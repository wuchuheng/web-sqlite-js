# Web SQLite Phase 1 engineering review

**29 December 2026 · Local verification**

Scope follows the [charter](DEVELOPER_ADOPTION_CHARTER.md) and [milestone register](DEVELOPER_ADOPTION_MILESTONES.md#milestone-register). Codex implemented and ran the checks below. The maintainer retains technical sign-off and release authority. There was no committed delivery date.

## Tested revisions

| Scope                                               | Git commit                                 | Interpretation                                                                                                          |
| --------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Published core, npm `latest` and local tag `v2.6.1` | `0baaa5abdd8e8c0ff789c16b6fd4e0af7b32019b` | Public dependency used by the site                                                                                      |
| Starting checkout                                   | `43711b9699bcd6b5befd6383af4e19b35ae4fc70` | Main before the implementation                                                                                          |
| Shared implementation                               | `94641f42c88b969ce0053e80663beea7a79b0a08` | Library, test consumers and the first complete guides                                                                   |
| R1 local beta                                       | `d58be1c2619afd83397020d0d4586ae008b49e93` | Separate version and README commit on the shared implementation                                                         |
| Site content                                        | `2b954e7db7b19d956f4d2374ebb1509bd79096ea` | Shorter mobile tables and explicit Next.js and Nuxt navigation                                                          |
| Site verification                                   | `05a3b421b2f6c8c142f9b9281608fe1c05b32949` | Same site content. Accept both Cloudflare and Vite preview URLs in the test and prefer the npm cache in chapter checks. |

The main checkout retains its original version. The site verification commit also passed the full local package check (see `checked-package.log`). Its 2.6.1 build is for regression testing only. The existing registry version cannot be reused. The adapter beta is a **local archive only**. The site uses the published core. The site verification revision and the beta have identical library code. The last two site commits change only guides and their test runners. The local review branches are `review/adoption-site` and `review/adoption-beta`.

Run the checks from clean checkouts. The original logs, traces, route inventory and screenshots are stored locally under `tmp/adoption/`. These ignored artifacts are separate from Git. The commands below recreate the checks. The test environment was Linux, Node 22.20.0, npm 10.9.3, Chromium 143.0.7499.4 and D2 v0.11.0.

## Documentation

**D1 · Local pass.** In a fresh npm project, the latest tag, installed package and site pin all resolved to 2.6.1. The registry and installation integrity matched. Run `npx tsx scripts/check-published.ts` on the site revision. The [README](../README.md) module printed `[{"body":"High tide"}]`, closed the handle and returned the same row after reloading with both writes removed. The real [jsDelivr module](https://cdn.jsdelivr.net/npm/web-sqlite-js@2.6.1/dist/index.js) passed the same test after a transient network failure. The [selection guide](../vitepress-docs/why.md) dates and links the comparisons. See `checked-published.log`. The revised README has not appeared on npm.

**D2 · Local pass.** Ran `npm ci`, `npm run docs:build` and `npm run docs:check`. The build regenerated the checked-in diagrams without a Git diff. Verification covered the nine setup choices, search, keyboard controls, example output, downloads, storage isolation, reset and practice data. The new SolidJS Quick Start was also extracted from the rendered page and bundled with Vite and Solid. It returned the Alice row and closed on both loads. See `solid-start.log`, `final-build.log` and `checked-docs.log`.

- Wrangler 4.155.0 dry run read 318 assets. On its local origin `http://127.0.0.1:19137`, Chromium checked 61 sitemap pages, 438 distinct internal links and 113 legacy anchors. Five generated tab control IDs were excluded. The two header help URLs work. The practice link starts the interactive mode and its active database reported library 2.6.1 and SQLite 3.55.0. See `routes.json`, `final-routes.log` and `final-dry.log`.
- The homepage link opened Field notes. A fresh context saved `Tide 5f51d4f6-89a9-43cb-828c-4a3ca99cd171`, marked it complete, added an open note, reloaded the page and filtered the list. Node SQLite independently read the downloaded file, verified both rows and returned `ok` for the integrity check. The first Wrangler run exposed a test that required an HTML suffix. The corrected check accepts both addresses. The CDN sample returned `Hello from CDN` twice. All five labs passed with real jsDelivr traffic. See `checked-cdn.log` and `final-traces/articles-cdn.zip`.
- The 31 Blog, Tutorials and Frameworks pages were checked at 390 and 1280 CSS pixels in light and dark themes with reduced motion. The six diagram pairs and screenshots were decoded and enlarged, with Enter, Escape and focus return tested across 48 combinations. See `checked-visual.log` and `screens/`. Physical phones and additional browser engines remain untested in this review.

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

**F1–F5 · Local pass.** The [shared state tests](../tests/e2e/framework-state.e2e.test.ts) and [read guards](../tests/e2e/adapter-reads.e2e.test.ts) exercised a real Worker. The [installed applications](../tests/frameworks) ran the common notes workflow. Each consumer used its own fresh Chromium context and UUID on `http://127.0.0.1/`. The same context read the marker after a full reload without another insert. The exact markers are in `beta-check.log`.

| Case | Observation                                                                                                                                                                                                                                                                              |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1   | Missing setup identified the required provider or plugin and started zero Workers. An invalid migration rejected a waiting action. Remount succeeded. Removing a child stopped its reads and left the editor usable.                                                                     |
| C2   | A write returning rows and scripts were refused before side effects. The read guard was removed after each request. Ordinary core writes and `db.query` with `RETURNING` still worked.                                                                                                   |
| C3   | Startup returned undefined, then an empty array and null. A changed selection updated the detail. The shared test discarded a superseded result. Repeated equal bindings caused zero extra requests.                                                                                     |
| C4   | One insert left the list and detail at one read each. A failed list refresh retained prior rows. A successful retry brought the list to three reads with the detail and insert counts still at one.                                                                                      |
| C5   | Named and positional bindings, quotes, signed 64-bit integer values and bytes survived transport. The action captured its argument before synchronous loading listeners could change it.                                                                                                 |
| C6   | Changing selection mid-save kept both writes on the original ID. A second audit insert failed and rolled back the edit. A successful callback returned the target ID.                                                                                                                    |
| C7   | An independent action remained usable after a rejection. Retry cleared the affected error. Disposal suppressed late updates. The installed scenario recorded four list reads, four detail reads and three insert attempts, including one deliberate duplicate, before the disposal test. |

| Milestone | Tested version                   | Additional evidence                                                                 |
| --------- | -------------------------------- | ----------------------------------------------------------------------------------- |
| F2        | React 18.3.1 and 19.2.5          | Strict Mode replay, stable `exec` identity, hide and restore via Activity on 19.2.5 |
| F3        | Vue 3.5.26                       | Plugin, root and child, destructured refs, reactive bindings and disposal           |
| F4        | Angular 21.2.28                  | Angular compiler, required signal input, component teardown and injector cleanup    |
| F5        | SolidJS 1.9.12                   | Context, accessors and owner cleanup                                                |
| F5        | Svelte 5.63.0                    | Readable stores, changing bindings and component destruction                        |
| F5        | Next.js 16.1.6 with React 19.2.5 | Production build, server render, hydration, persistence and route disposal          |
| F5        | Nuxt 4.4.8 with Vue 3.5.39       | Production build, server render, hydration, persistence and route disposal          |

**R1 · Local pass.** From the beta commit run `npm ci`, `npm run package:check` and `node scripts/check-ssr-consumers.mjs tmp/release/web-sqlite-js-2.7.0-beta.0.tgz`. The clean checkout passed lint, format, types, 104 unit tests, 127 Chromium tests, native installation without framework peers, six adapter installations, SSR and download integrity. The pre-upload path now checks the actual archive against the same six consumers. See `beta-ci.log`, `beta-check.log`, `beta-ssr.log` and the eight Playwright traces under `candidate/`.

- The retained archive `tmp/adoption/candidate/web-sqlite-js-2.7.0-beta.0.tgz` contains 453,776 bytes. Its SHA-512 integrity is `sha512-3jjsljpVIusQQwkKM5AYAE2i4GP+WOb9CJVRSq1ocrvOsrQPehdckN7zfFJCxNvbRjuDO3dGtQjKdN6HnyOMwg==`.
- Native `dist/index.js` remains a single browser module. The published 2.6.1 file measures 687,021 bytes raw and 438,074 with Node gzip. The same-version development build measures 687,428 and 438,173. The beta measures 687,435 and 438,179. The additional code enforces the SQLite read guard and the beta embeds a longer version string. The framework code is outside the native module. These sizes describe files on disk. Transfer sizes depend on the host.

## Release decision

| Milestone | Decision and owner                                                                           | Recheck trigger                                                                                                                                                             |
| --------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R2        | Hold for the authorized release operator. No npm upload or tag push.                         | Confirm the release revision and archive, then verify registry integrity, tag target, channel and a fresh real CDN request.                                                 |
| R3        | Hold for the deployment operator. Local Wrangler and dry-run evidence only.                  | After deployment verify revision, isolation headers, direct links, new and returning sessions and actual practice database version.                                         |
| D4        | Unobserved. No participant timings, referrals, download lift or independent adoption claims. | The product owner can use the [observation sheet](DEVELOPER_ADOPTION_MILESTONES.md#observation-sheet) with three new developers after R3. Review each framework separately. |

There was no remote CI run, external post or recruitment. Keep the published guides on the verified core until R2. Recheck any replacement archive. The [independent product decisions](DEVELOPER_ADOPTION_MILESTONES.md#independent-product-decisions) remain unscheduled or deferred.
