# Web SQLite developer adoption milestones

**Plan date** 2026-12-29 · **Status** Beta and site verified · D4 self-assessment complete · Field observations pending · **First reviews** D1 and F0

**Outcome.** A developer can choose Web SQLite, save a note in a browser, reload it and build the same feature in a familiar framework. If the save succeeds and the following read fails, the developer can recover without writing twice.

The [adoption charter](DEVELOPER_ADOPTION_CHARTER.md) owns product scope and API behavior. This plan applies the [milestone design principles](MILESTONE_DESIGN_PRINCIPLES.md) to that scope. The [previous site milestones M1–M5](DOCUMENTATION_EXPERIENCE_CHARTER.md#delivery-plan) supply regression cases. Their historical results do not establish acceptance for a new revision.

## Starting point and delivery decisions

At planning time the source is `43711b9699bcd6b5befd6383af4e19b35ae4fc70`. The local `v2.6.1` tag points to `0baaa5abdd8e8c0ff789c16b6fd4e0af7b32019b`. The [library manifest](../package.json) exposes only the root entry. The [site](../vitepress-docs/package.json) pins the published package separately. The charter and this plan are working-tree documents. Record their committed revision at the first review. A version number alone cannot identify the tested source, archive or deployment.

- **First useful site release.** Take D1 and D2 through R3 using an already published core. Show a real reload, the first illustrated tutorial and working navigation. The adapter work can run in parallel.
- **First framework release.** Resolve F0, prove F1, then build React and Vue 3 against the same acceptance cases. Target both for the first adapter package. Angular has its own review and can ship in the next package. Repeat the release checks for each version.
- **Public claims.** An example that imports an adapter needs a verified published version containing that entry. An early core-only example may ship without it. Tell readers which path the example uses.

The diagram shows the first site deployment and the proposed React and Vue package. Each R3 checks a distinct deployment. D1 and F0 can start together. Arrows show dependencies, and the spacing carries no timing information.

```mermaid
flowchart TD
    D1["D1 · First query"] --> D2["D2 · Working guides"]
    D2 --> Site["R3 · Core site verified"]
    Site --> D4["D4 · Observe first use"]
    F0["F0 · API decisions"] --> F1["F1 · Database behavior"]
    F1 --> F2["F2 · React"]
    F1 --> F3["F3 · Vue 3"]
    F2 --> R1["R1 · Candidate archive"]
    F3 --> R1
    R1 --> R2["R2 · Registry and CDN"]
    R2 --> Guides["R3 · Adapter guides verified"]
    D2 --> Guides
    classDef docs fill:#e0f2fe,stroke:#0369a1,color:#0c4a6e
    classDef library fill:#f3e8ff,stroke:#7e22ce,color:#581c87
    classDef release fill:#dcfce7,stroke:#15803d,color:#14532d
    class D1,D2,D4 docs
    class F0,F1,F2,F3 library
    class R1,R2,Site,Guides release
```

## Milestone register

The table names the outcome under review. Each estimate covers implementation, verification and review in person-days for a contributor familiar with this repository. The decision is a zero-duration point on the schedule. These are low-confidence planning estimates until the first examples and technical tests run. They exclude recruitment, review queues, registry propagation and external publication waits. No calendar dates, staffing or release versions have been committed.

| ID  | Event                                                  | Required before acceptance                          | Work owner      | Effort                      |
| --- | ------------------------------------------------------ | --------------------------------------------------- | --------------- | --------------------------- |
| D1  | First query works from the README                      | Existing core and version inventory                 | Docs            | 2–3                         |
| D2  | New site sections have a working first path            | D1                                                  | Docs            | 5–8                         |
| D3  | A chapter or follow-up tutorial is reproducible        | D2 and R2 if it uses a new adapter                  | Docs            | 2–4 per article or tutorial |
| D4  | Usability and adoption are assessed                    | R3 for the measured cohort                          | Product         | 1–2 per review              |
| F0  | The four operations have testable contracts            | Agreed Phase 1 scope                                | Library         | 1–2                         |
| F1  | The shared database behavior is safe                   | F0                                                  | Library         | 4–7                         |
| F2  | React notes app passes                                 | F1                                                  | React adapter   | 3–5                         |
| F3  | Vue 3 notes app passes                                 | F1                                                  | Vue adapter     | 3–5                         |
| F4  | Angular notes app passes                               | F1                                                  | Angular adapter | 3–5                         |
| F5  | One additional environment passes                      | F1 plus its base adapter where applicable           | Adapter         | 2–5 per environment         |
| R1  | A release archive is installable                       | All included changes accepted for candidate testing | Release         | 1–2 per candidate           |
| R2  | Published package identity and CDN are verified        | R1 and release authorization                        | Release         | 0.5–1 per release           |
| R3  | A site deployment works for returning and new visitors | Accepted site scope and published dependencies      | Docs            | 0.5–1 per deployment        |

**Earliest reviewable deliveries.** D1 + D2 take an estimated **7–11 person-days** before deployment. F0 + F1 + F2 + F3 + R1 take **12–21 person-days** for the first two adapters through candidate review. With two available adapter contributors after F1, the longer of F2 and F3 determines when a combined candidate can be reviewed. Do not add their parallel elapsed times. Re-estimate after D1, the first D3 pair and F1. Assign named contributors and forecast dates when capacity is known.

**Decision rights.** The work owner assembles evidence. The project maintainer decides technical acceptance and records the exact scope. The product owner decides usability follow-up, priority and changes to the release scope. The authorized release operator controls publication. One person can fill several roles. Passing a review does not itself authorize a push, publication or external post.

## Documentation and adoption

### D1 · A developer can decide and run the first query

**Deliver.** Implement the [first visit plan](DEVELOPER_ADOPTION_CHARTER.md#delivery-order) in the [README](../README.md), selection guide and homepage links. Put the shortest complete bound write, read, expected result and close before the feature list. Keep browser requirements and upgrade warnings visible. Compare the named alternatives on the same tasks and date any measurements.

**Pass with** a version inventory, comparison sources and clean-browser transcript. Record the package version, source commit, npm channel, real CDN URL, site pin and installed version separately. Explain differences. Run the README example verbatim from a fresh consumer and the pinned CDN import over the network. Verify the row and closure. Keep the install line and version pins required by [release checks](../scripts/release-checks.ts). Withhold claims for an unreachable artifact. A changed npm README still needs R1 and R2.

### D2 · Readers can find and finish the first application

**Deliver.** Add [Blog, Tutorials and Frameworks](DEVELOPER_ADOPTION_CHARTER.md#site-sections). Include the reload experiment, the notes tutorial, React and Vue core paths, native CDN and SolidJS as the ninth Quick Start choice. Retain vanilla Vite, Examples, Guide, API Reference, DevTools and the Playground. Split the method reference into linked pages and preserve the index, existing anchors and both forms of the published [header help link](../src/config/config.ts).

**Pass with** the [site checks](#site-checks), a route and anchor inventory, screenshots, example output and the exported file check. From the homepage, find the guide, create a distinct note, mark it complete, reload, filter and export it. Use the [persistence test](#persistence-test). Check one incoming link per legacy anchor and a direct reload for every new destination. Verify search can find parameter binding, rollback and header setup. Release this slice independently of D3.

### D3 · One chapter or project is ready for readers

Record the URL, tested package and example run for each of the [eight articles](DEVELOPER_ADOPTION_CHARTER.md#blog-series-by-environment). The reload experiment in D2 counts separately.

| Batch                | Chapters                        | Notes app articles |
| -------------------- | ------------------------------- | ------------------ |
| First                | Native JS via CDN, React, Vue 3 | 3                  |
| Next                 | Angular, SolidJS, Svelte        | 3                  |
| Server-rendered apps | Next.js, Nuxt                   | 2                  |

**Pass each article with** one working app from the first query through saving a notebook and its notes. Verify one-to-many data, a join, successful commit, failure of the second write with neither change retained, cleanup and reload. Native uses one HTML file. Next.js and Nuxt show browser initialization, hydration and navigation. Run the [site checks](#site-checks) for each batch. Accept the follow-up to-do and backup tutorials individually with a runnable project, a failure exercise and expected output. Keep restore instructions pending a verified import path.

### D4 · A product decision follows actual use

**Observe** the [four existing tasks and time targets](DOCUMENTATION_EXPERIENCE_CHARTER.md#what-success-looks-like) with three developers new to the project. Keep the proposed threshold of at least two independent successes per task. For each released adapter, ask a developer familiar with its framework to find the four operations, predict when SQL runs and add a note. Fail the refresh after commit. Observe whether the developer retries only the read and confirms exactly one new note. Identify which frameworks remain unobserved.

**Pass the assessment with** task counts, times, failure points and a recorded decision to expand, fix and retest, or defer. A missed target triggers a named fix and repeat of that task before claiming success. Keep the outcome separate from release correctness. For each published batch, propose comparing four non-release weeks before and after launch. Record URLs, dates, referrals where available, public dependents and external projects separately from npm downloads. Mark absent data as unknown. Follow the [channel and disclosure rules](DEVELOPER_ADOPTION_CHARTER.md#publication-and-feedback) for any authorized distribution.

#### Observation sheet

Use a separate copy per participant after deployment. Record the release, origin, device, browser, date, prior framework experience and an anonymous participant ID. Start with a clean practice profile and an existing blank Vite app. Avoid showing the expected result before each task.

| Task prompt                                                                                                 | Measure                                                         | Observation |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------- |
| After viewing the page, explain where queries run, whether a server is required and what survives a reload. | Hide the page after 10 seconds. Record the three answers.       | Unobserved  |
| Add a unique note or row and find it after reloading.                                                       | Record the first action and any hints.                          | Unobserved  |
| Use Quick Start to read the example twice in a blank app.                                                   | 10 minutes, record header and result checks.                    | Unobserved  |
| Show how to bind parameters, roll back a transaction and fix missing SharedArrayBuffer.                     | 30 seconds per question. Record the route or search term.       | Unobserved  |
| For a released framework, predict which operations run SQL and save one note. Retry after a read failure.   | Record the action chosen and count matching rows independently. | Unobserved  |

For the last task use a disposable app. Simulate a failed list read after the insert commits, restore the query and leave the recovery choice to the participant. Record elapsed time, success without hints, first point of confusion and the proposed fix. Keep raw notes private. Summarize independent success counts out of three and record the product decision here after observation.

## Framework delivery

### F0 · Contract ready for implementation

**Keep fixed** the [four operations and result fields](DEVELOPER_ADOPTION_CHARTER.md#four-database-operations), manual refresh, the [framework-specific setup](DEVELOPER_ADOPTION_CHARTER.md#framework-equivalents) and the standalone native entry. No `live` option, table tracking or cross-tab synchronization enters Phase 1.

**Pass with** a maintainer decision and a type example plus expected event sequence for each question below. See the [candidate choices and version matrix](DEVELOPER_ADOPTION_CHARTER.md#candidate-behavior-and-compatibility). A pending decision holds only the affected signature or behavior. Experiments and unrelated site work can continue.

| Decision                              | Example the decision must resolve                                                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `refresh()` return and error contract | The insert commits and the read fails. Show how the caller observes failure and retries only the read.                                                              |
| Overlapping calls                     | Two refreshes, a parameter change during a read and two rapid writes. Specify execution counts, promise outcomes and when loading clears.                           |
| Compatibility and entry points        | List each public subpath, supported framework versions, optional peers, runtime and declaration outputs. Include the root-only consumer and server import behavior. |

### F1 · Shared behavior verified on the browser database

**Pass F1** when a framework-independent browser test exercises C1–C7 against a real Worker, the affected unit and browser suites pass, and [core query behavior](../src/types/DB.ts) remains intact. Use explicit setup, input changes and disposal in the test. F2–F5 repeat the cases with each framework's own lifecycle, diagnostics and bindings. Retain the observed application SQL counts, returned state, data and failure path for each case.

| Case                     | Exercise                                                                                                                                        | Required observation                                                                                                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1 · Connection          | Omit setup. Then mount two consumers while opening, remove one, fail a migration, retry, dispose during open and replace the database.          | Missing setup names the required provider or plugin and opens nothing. One shared open per owner. Siblings remain usable. Waiting calls reject on open failure. No leaked reservation or write sent to a replacement. Reopen after confirmed close. |
| C2 · Safe reads          | Exercise [cursor rejection cases](../tests/e2e/inspection-cursor.e2e.test.ts) on mount and refresh, including scripts and `INSERT … RETURNING`. | SQLite verifies a single read-only result statement before execution. Zero side effects. Ordinary writes still work. Existing [core tests](../tests/e2e/inspection.e2e.test.ts) remain valid.                                                       |
| C3 · Results             | Wait through startup, query empty and populated data, change ID from 1 to 2 before the first result, then rerender with equal inputs.           | Initially undefined, then `rows` is an array and `row` is one record or `null`. Only the latest detail appears. Equal bindings and unrelated renders cause zero extra SQL.                                                                          |
| C4 · Refresh             | Add one item, then fail the explicit list refresh and retry it.                                                                                 | The commit causes zero automatic reads. Each isolated refresh issues one list read and no detail read. Failure retains prior rows and reports a read error. Retry leaves exactly one new item.                                                      |
| C5 · Bindings            | Change a queued argument and test named and positional parameters, quotes, `bigint` and binary data.                                            | The executed statement receives the values captured at invocation with original types preserved where supported. No SQL interpolation or proxy crosses the Worker boundary.                                                                         |
| C6 · Transactions        | Change selection between the note update and audit insert. Repeat with a failing audit insert.                                                  | Both writes target the original ID. A failure rolls back both. On success the callback result returns after commit. Refresh outside the transaction.                                                                                                |
| C7 · Disposal and errors | Trigger independent actions, reject one, retry and dispose during a pending read.                                                               | The affected action alone shows failure. Recovery clears its error. Disposed views receive no late result. No implicit retry of a write.                                                                                                            |

### F2 through F5 · Independently usable adapters

**Pass each environment with** C1–C7 results, a compiling typed notes app, its browser recording or test trace and the [persistence test](#persistence-test). Use the [charter examples](DEVELOPER_ADOPTION_CHARTER.md#saving-a-note-and-refreshing-the-right-views). These reviews cover source behavior. R1 repeats consumer checks on the distribution.

| ID                   | Extra checks for this environment                                                                                                                                                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F2 · React           | One `SqlProvider` shares the connection in Strict Mode. Remount safely. Check destructured `rows` and `row`, independent action state, explicit refresh and cleanup.                                                                                     |
| F3 · Vue 3           | Install `app.use(createSql("notes"))` before mount. Read from the root and a child. Check destructured refs, getter changes and reactive arrays and named objects on reads, writes and transaction calls. Only app disposal closes the connection.       |
| F4 · Angular         | Register `provideSql` and use `inject(Sql)`. Read signals after required inputs bind. Verify component destruction stops its reads and injector destruction closes the database. Separate action failures locally and exercise the four service methods. |
| F5 · Per environment | Review SolidJS owner cleanup and Svelte disposal independently. Next.js requires F2 and Nuxt requires F3. Each reuses its base adapter. Verify server import and render without browser globals, hydration, route changes and return navigation.         |

F2 and F3 can proceed independently after F1. Prioritize them before F4. Sharing a package creates a release dependency only for entries actually included. Include every shipped entry in regression tests on subsequent releases.

## Release and verification

### R1 · An installable candidate

From a clean candidate commit run `npm ci`, install Chromium as needed and run `npm run package:check`. The [release script](../scripts/release.ts) runs `npm test`, packs and installs the archive and checks that the checkout has stayed clean. Capture the full SHA, version, archive, integrity, CI log and [tarball test](../scripts/check-tarball.ts) results. Source aliases in [Vitest](../vitest.e2e.config.ts) cannot prove package exports.

**Pass with** a clean consumer per included adapter installed from that same archive. Compile types and run the notes tests on the declared version matrix. Check every runtime entry and declaration, optional peers, absence of framework dependencies for native consumers and the single-file root. Record raw and compressed size against the last known good artifact. Hold publication for a missing export, data regression or unexplained change to standalone delivery.

### R2 · The published package matches the intended release

**Before upload.** The [current script](../scripts/release.ts) rebuilds and replaces the archive at the same path. Its [consumer check](../scripts/check-tarball.ts) verifies the native entry and [all five adapter subpaths](../scripts/check-frameworks.ts) against the archive about to be uploaded. Preserve R1 evidence outside that path. Hold an unverified replacement for a new R1 review.

**After upload.** Follow the [release and recovery procedure](../agent-docs/06-implementation/04-release-and-rollback.md). Retain the archive actually published. Check channel, npm version, `gitHead`, registry integrity, Git tag target and a fresh CDN import. Record the exact URL and browser output. Only promote a site pin after these checks.

On mismatch, stop promotion, preserve the archive and examine registry state. The recovery command can push a tag. Never republish an accepted version or move an existing tag. For a defect, assess storage compatibility, pin a working build and prepare a new version. Protect user files.

### R3 · The deployed site delivers the reviewed paths

**Before merging** run the [site checks](#site-checks). A [push to main](../.github/workflows/deploy-docs.yml) deploys independently of [package tests](../.github/workflows/test.yml). Coordinate deployment with the authorized operator. When adopting a new package, update the site dependency, lockfile, examples, [CDN sample](../samples/cdn.html) and [llms.txt](../vitepress-docs/public/llms.txt) together after R2.

**Pass with** the deployed revision, deployment run, changed URLs, isolation headers and Playground `devTool.getInfo().libraryVersion`. Verify fresh and returning sessions, direct links, search and the persistence test on the deployed origin. If the release breaks startup, links or stored data, stop promotion and restore a compatible previous site. Never clear visitor data to recover.

### Site checks

Run `npm ci`, `npm run docs:build` and `npm run docs:check`. Extend [site checks](../vitepress-docs/scripts/check-site.ts) and [executable snippets](../vitepress-docs/scripts/check-examples.ts) for new content. Separately compile framework examples and open the real CDN page. A text match or local import map cannot prove those paths.

For every new post and tutorial, follow the [illustration rules](DEVELOPER_ADOPTION_CHARTER.md#illustration-and-site-checks). Regenerate diagrams with [D2 v0.11.0](../vitepress-docs/scripts/render-diagrams.ts). Review the checked-in SVG, alt text and real screenshots. Check phone and desktop layouts, both themes, keyboard and reduced motion. Record physical device checks separately. Verify titles, canonicals, sitemap, navigation, local search and legacy links.

### Persistence test

Use a unique marker, a dedicated database and a recorded browser profile and origin. Write once. Reload the page on the same origin and profile. Read the marker before any seed or repeated insert. Retain the trace and result. For export exercises, independently check SQLite integrity and the marker in the downloaded file. A reopened connection alone is insufficient.

## Independent product decisions

The remaining [P1 and P2 charter items](DEVELOPER_ADOPTION_CHARTER.md#delivery-order) have separate reviews. No item below is a prerequisite for the initial documentation or adapter package. The product owner selects a work owner and estimate when each item enters planning.

| ID  | Priority and scope         | Entry and evidence for the decision                                                                                                                                                                                                      |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| X1  | P1 · Import and recovery   | Agree destination, conflicts and migration history. Round-trip into a separate destination. Demonstrate preservation of data and metadata after corruption, cancellation, storage failure and version mismatch before promising restore. |
| X2  | P1 · Batch writes          | Compare 10,000 equivalent bound inserts with a grouped Worker request under matched conditions. Record timings, messages, rows and rollback. Decide whether to add an API.                                                               |
| X3  | P1 · Vite, Drizzle, Kysely | Review separately. Demonstrate development headers and document production hosting. For each integration, run a clean app with bound writes, reads, supported transaction failures and reload.                                           |
| X4  | P2 · Deferred research     | Reconsider table-aware refresh, cross-tab delivery and hosting without isolation only with separate use cases and measurements. Require two-tab evidence for cross-tab claims and storage compatibility tests for a new backend.         |

## Decision log

The [29 December engineering review](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#release-decision) records the latest release and [first-use assessment](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#first-use-assessment). The initial planning entries below preserve the starting point.

All D, F and R reviews started **Planned**. X1–X3 are unscheduled and X4 is deferred. No review has passed by virtue of writing this plan.

Use the [review record](MILESTONE_DESIGN_PRINCIPLES.md#review-record) for each ID and variant. Link evidence to its criterion, such as `F3/C5`. Keep source, archive, registry, deployment and human observations distinct. Label local results provisional until tied to a reproducible revision. Store reports outside the candidate checkout during clean release checks.

| ID and scope          | Target / forecast / actual | Candidate and evidence    | Reviewer and decision | Action and recheck                                 |
| --------------------- | -------------------------- | ------------------------- | --------------------- | -------------------------------------------------- |
| D1 · Core onboarding  | Unscheduled                | Pending version inventory | Maintainer · Planned  | Docs owner collects the package and CDN record     |
| F0 · Phase 1 contract | Unscheduled                | Pending decisions         | Maintainer · Planned  | Library owner supplies the three decision examples |

### 29 December 2026 · Local engineering verification

| IDs        | Evidence                           | Engineering result                                                                         | Next decision                                                            |
| ---------- | ---------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| D1, D2, D3 | Site `05a3b42` and published 2.6.1 | Core onboarding, 31 pages, API and examples passed locally.                                | Maintainer reviews the core site for deployment.                         |
| F0–F5, R1  | Beta `d58be1c`                     | Contract implemented. Native, six framework consumers and two server-rendered apps passed. | Superseded after two new regression tests failed. See the recheck below. |
| R2, R3     | Local package and site only        | Hold for authorized publication and deployment.                                            | Release and docs operators verify the public artifacts separately.       |
| D4         | No user sessions                   | Unobserved.                                                                                | Product owner measures the published cohort after R3.                    |

### 29 December 2026 · Framework recheck

The first beta is withdrawn from consideration. A cross-window byte buffer changed before dispatch (C5), and a throwing listener could misreport a write as rejected (C7). Both fixes are in `0e0b395`. The site inputs are unchanged and the production site checks passed again with live CDN requests. The replacement local beta `8087654` passed the [expanded F1–F5 and R1 checks](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#frameworks-and-archive), including 129 browser tests and eight installed application runs. The Svelte recheck below supersedes that local build. R2 and R3 remain on hold. The [download baseline](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#download-baseline-before-deployment) is preliminary. D4 still needs participant observations and post-launch data.

### 29 December 2026 · Svelte and site upgrade recheck

C7 failed in an additional Svelte consumer test on `8087654`. A throwing subscriber blocked notifications to a second subscriber. The fix in `691ede4` passed that test. The new local beta `43dcb89` (2.7.0-beta.1) passed the [full candidate checks](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#frameworks-and-archive). The [site upgrade rehearsal](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#documentation) kept one user-created row across a service worker replacement. The maintainer reviews this candidate and the [version matrix](DEVELOPER_ADOPTION_CHARTER.md#candidate-behavior-and-compatibility). At this checkpoint, the new routes still returned 404 and the new beta was absent from npm.

### 29 December 2026 · Publication and production verification

The maintainer approved R2, D3 and R3 and delegated D4 to Codex for a first-use walkthrough. The [release decision](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#release-decision) records the exact commits, package identity and Cloudflare deployments.

| Scope          | Actual result                                                                                                                                                           | Decision and follow-up                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| F0–F5, R1, R2  | Published `2.7.0-beta.1` from `43dcb89`. Registry, archive, tag, npm install and CDN verified.                                                                          | Pass for beta. Keep `latest` on 2.6.1.                                                                                       |
| D1–D3, R3      | Deployed `5868aa4`, then `7a2fd10`. Verified 16 chapter examples, five labs and all 61 pages.                                                                           | Pass. Preserve the reviewed site on the next push to main. Existing tabs may need a reload after the worker updates.         |
| D4 walkthrough | [Three browser profiles and five adapters](DEVELOPER_ADOPTION_REVIEW_2026-12-29.md#first-use-assessment) passed. The first release lacked a clear path to the adapters. | Added and retested the guide. Retain the stable onboarding path.                                                             |
| D4 field study | Zero recruited developers. The pre-launch baseline is confirmed.                                                                                                        | Leave the human thresholds and download change unassessed. Revisit after independent observations and four comparable weeks. |

A failed or missing required check holds the affected scope and its dependents. Independent paths continue. Record the failure, owner and retry trigger. When scope or a dependency changes, preserve the prior decision and dates, identify affected cases, rerun them and append a new review. A narrower release must exclude the deferred behavior from its exports, documentation and claims.
