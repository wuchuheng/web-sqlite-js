# Web SQLite database discovery charter and build plan

**Status** — Implemented and verified locally on 2026-12-26 in the library worktree based on `302b098`. The local package reports version `2.3.1`.

**Goal** — Open a database once in the application and inspect that exact connection in the console. Application code and DevTools use the same public API. The library works independently of Chrome and the extension.

This repository owns the page API and connection lifecycle. The companion plan is `web-sqlite-js-dev-tools/agent-docs/01-discovery/04-database-discovery-charter.md`.

## Public contract

Use `window.sqlite[dbName]` to get the original `DBInterface` returned by `openDB()`. Use `Object.keys(window.sqlite)` to list open databases after initialization. Only database entries appear in this collection. Register and remove all three listeners on `window`.

### Three events on window

| Event               | Type and payload                                | What the listener can observe                                                                 |
| ------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `web-sqlite:ready`  | Plain `Event` without a database name           | The collection is readable, even when empty. Fired once on installation in each window.       |
| `web-sqlite:opened` | `CustomEvent` with `detail: { dbName: string }` | The named instance is already available at `window.sqlite[event.detail.dbName]`.              |
| `web-sqlite:closed` | `CustomEvent` with `detail: { dbName: string }` | That key has been removed and the name is available for reuse. Other connections remain open. |

Each successful open or close emits exactly one corresponding window event. The event type identifies the operation. The payload contains only the short name. The current collection provides the database list. SQL logs remain on `db.onLog()`.

The last close leaves an empty collection. Reopening a database fires only `web-sqlite:opened`. Page destruction ends observation of the document. The library promises no final event on unload and never synthesizes a batch of close events. Each iframe has its own window.

### Names and storage

| Input to `openDB()`            | Public key and `detail.dbName` | Console lookup                 | OPFS directory in 2.4.0-beta.1 |
| ------------------------------ | ------------------------------ | ------------------------------ | ------------------------------ |
| `"users"` or `"users.sqlite3"` | `"users"`                      | `window.sqlite["users"]`       | `users/`                       |
| `"orders.eu"`                  | `"orders.eu"`                  | `window.sqlite["orders.eu"]`   | `orders.eu/`                   |
| `"foo.sqlite3.sqlite3"`        | `"foo.sqlite3"`                | `window.sqlite["foo.sqlite3"]` | `foo.sqlite3/`                 |

Reserve the [normalized registry name](../src/registry/database-registry.ts) and remove exactly one terminal `.sqlite3` for the public key. Preserve internal dots and case. Both spellings of `users` share one reservation and one key. In 2.4.0-beta.1 the [OPFS directory](../src/release/opfs-utils.ts) matches that key. Reject an empty key such as a suffix-only `.sqlite3`. The initial file is `users/versions/0.0.0.sqlite3`. A populated directory from a different layout cannot be claimed as a new database. Closing a connection leaves its data on disk.

On a fresh page, `window.sqlite` is initially undefined. Once installed, the read-only getter returns a shallow-frozen snapshot with a null prototype. Names such as `constructor`, `__proto__` and `addEventListener` are ordinary keys. Missing entries return `undefined`. A saved snapshot retains its old keys, so read `window.sqlite` again after each event. Freezing protects membership only. Any page script with a connection can execute SQL and close it.

### Observe two databases

This example uses a fresh window and a dynamic import so the first listener sees initialization. Events have no replay. For a page where the library is already loaded, install the same listeners and read the current snapshot immediately. Skip the example opens when inspecting existing connections.

```js
function inspect(event) {
  if (window.sqlite === undefined) return;
  console.log(event?.type, event?.detail?.dbName, Object.keys(window.sqlite));
}

window.addEventListener("web-sqlite:ready", inspect);
window.addEventListener("web-sqlite:opened", inspect);
window.addEventListener("web-sqlite:closed", inspect);

try {
  inspect();
  const { openDB } = await import("web-sqlite-js");
  const users = await openDB("users");
  const orders = await openDB("orders.sqlite3");
  console.assert(window.sqlite["users"] === users);
  console.assert(window.sqlite["orders"] === orders);
  await users.close();
  console.assert(window.sqlite["users"] === undefined);
  console.assert(window.sqlite["orders"] === orders);
  await orders.close();
} finally {
  window.removeEventListener("web-sqlite:ready", inspect);
  window.removeEventListener("web-sqlite:opened", inspect);
  window.removeEventListener("web-sqlite:closed", inspect);
}
```

| Step         | Event on `window`   | `detail.dbName` | Keys visible in the callback |
| ------------ | ------------------- | --------------- | ---------------------------- |
| Install      | `web-sqlite:ready`  | —               | `[]`                         |
| Open users   | `web-sqlite:opened` | `users`         | `["users"]`                  |
| Open orders  | `web-sqlite:opened` | `orders`        | `["users", "orders"]`        |
| Close users  | `web-sqlite:closed` | `users`         | `["orders"]`                 |
| Close orders | `web-sqlite:closed` | `orders`        | `[]`                         |

## Implementation

### 1. One registry per window

The [registry](../src/registry/database-registry.ts) uses a non-enumerable symbol on the [existing namespace](../src/global/namespace.ts) to share reservations and records across compatible bundles. The first bundle installs the getter, then dispatches `web-sqlite:ready` synchronously. Both public and legacy views are derived from the same committed records. The getter reuses the snapshot until membership changes.

[Global types](../src/types/global.ts) declare the optional, read-only snapshot and extend `WindowEventMap`. The [entry point](../src/main.ts) exports the snapshot and detail types. The [build](../vite.config.ts) retains the global declarations in the package, and the entry module is marked as having side effects to preserve bare imports.

### 2. Publish only committed transitions

| Path                                       | Required sequence                                                                                                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Open](../src/main.ts)                     | Replace the check-only step with synchronous name reservation before worker creation or any await. Reject duplicates during opening, use and closing with `DatabaseAlreadyOpenError`.       |
| Success                                    | Commit the record, update both views, dispatch `web-sqlite:opened`, then resolve with the same instance.                                                                                    |
| Failure                                    | Dispose of any [worker bridge](../src/worker-bridge.ts) created for the failed attempt, release only its reservation and propagate the error. Emit no open or close event.                  |
| [Close](../src/release/release-manager.ts) | Preserve mutex ordering. Await [worker confirmation](../src/worker.ts), remove only the matching instance, release the name, update both views, dispatch `web-sqlite:closed`, then resolve. |
| Failed or unconfirmed close                | Keep the entry and reservation, propagate the failure and emit no close event. A timeout alone cannot prove the worker closed the file.                                                     |
| Reopen                                     | Publish a fresh instance. A repeated or stale close must never remove its replacement or publish another close.                                                                             |

The registry publishes each transition in one place. Listener exceptions must leave the committed state and the caller's result intact. No Proxy, discovery timers, new event bus, cross-tab lock or storage migration is needed.

### 3. Preserve existing consumers and verify the package

Maintain `window.__web_sqlite.databases["users.sqlite3"].db`, record metadata and `onDatabaseChange` with its existing `action`, suffixed names, list and unsubscribe behavior. Both lookups must return the same instance. Legacy callbacks are separate from the three native events. Removing compatibility requires a separate decision.

See the [integration guide](../dev-tool-README.md) and [API reference](../vitepress-docs/api.md). Test the local package with DevTools before distribution.

## Build and acceptance

Run from the library root with dependencies and Playwright Chromium installed.

```sh
npm run typecheck
npm run build
npm run test:unit
npm run test:e2e
npx tsc --strict --target es2022 --module nodenext --skipLibCheck --noEmit src/types/global.type.test.ts
npm pack
```

The [E2E config](../vitest.e2e.config.ts) maps the package name to source. For a package check, run `npm run http` and open `http://localhost:8500/samples/index.html` in a fresh test profile. The [local server](../scripts/http-service.ts) supplies COOP and COEP headers. In the top frame console, run the example above with `await import("/dist/index.js")` in place of the bare package import. The sample iframe has a separate window.

Compile a consumer against `dist/index.d.ts` and check all three listener types and the lookup type. The [project configuration](../tsconfig.json) excludes [standalone type tests](../src/types/global.type.test.ts), so the project typecheck alone cannot establish the published contract.

### Local verification

Node 22.20.0, npm 10.9.3 and Chromium 143.0.7499.4. Both repositories had local changes. These results apply to the tested worktrees. The package used in the browser was `web-sqlite-js-2.3.1.tgz` (SHA-256 `83fbd908e539543d824eba455f8de7b1342d75fc8295d76f36dded2917c1849a`).

- [x] Typecheck, production build, 94 unit tests, 96 Chromium E2E tests, standalone declarations and a strict NodeNext consumer of the unpacked package passed. The VitePress site built successfully.
- [x] [Registry tests](../src/registry/discovery.unit.test.ts) and two independent imports of the packaged module confirmed one ready event, shared reservations and shared visibility. The five callbacks in the example matched exactly.
- [x] [Discovery E2E](../tests/e2e/database-discovery.e2e.test.ts) covers short keys, frozen snapshots, real OPFS connections, duplicate opens during initialization and close, failed initialization with retry, a simulated negative worker close reply, and stale handles after reopen. Existing [namespace](../tests/e2e/namespace-sync.e2e.test.ts) and [event](../tests/e2e/database-events.e2e.test.ts) suites also passed.
- [x] The previous extension built from `bc2bd7c` listed both suffixed names and opened the users table list. The updated extension worktree displayed short keys, inspected tables, streamed logs and tracked open and close transitions.

The browser checks used local HTTP fixtures with isolation headers. The failed-close case injected a worker error. Real storage failures and browser shutdown during a write were outside this run.

## Compatibility decisions

- **Occupied global.** Leave unrelated `window.sqlite` values untouched. Keep the legacy interface and skip the native events if the property is already present.
- **Suffix-only input.** The existing filename validation accepts `.sqlite3`. Preserve access through `window.sqlite[""]` and emit the same empty key. DevTools displays `.sqlite3` and identifies each selection by its instance.
- **Whitespace.** The registry trims names while [storage normalization](../src/release/version-utils.ts) preserves whitespace. For example, `" x "` has the public key `"x"`. Existing file paths are unchanged.
