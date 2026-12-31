# Release and Rollback Guide

This guide covers the npm package. The library version, SQLite engine version and active database migration are separate values. A package release does not create a database migration.

## 1. Prepare a release

Use Node.js 22.13 or later with npm, Git and Chromium. Run these commands from the library root.

```sh
npm ci
npx playwright install chromium
```

1. Select an unused stable version (`x.y.z`) or beta (`x.y.z-beta.n`). Use `npm view web-sqlite-js versions --json` to check existing versions.
2. Run `npm version <version> --no-git-tag-version`. This updates the library manifest and lockfile without creating an early tag.
3. Check that the npm version hook updated the CDN import in the root README to the exact package version. Keep the default install command unversioned. Document shipped behavior, including file formats or data migration requirements if they change.
4. Commit the source, tests, README, manifest and lockfile. Push the release commit. Keep the working tree clean throughout the checks.
5. Run `npm run package:check` locally. GitHub Actions runs the same command on pushes and pull requests. Neither publishes to npm nor pushes tags.

The check runs a production build, read-only lint and format checks, TypeScript, unit tests and Chromium E2E. It stages the distribution in a temporary directory and includes the committed source SHA as `gitHead`. The checked archive is saved under `tmp/release/`.

A fresh consumer installs that archive with install scripts disabled. It checks the package version, commit, README and license, compiles the public TypeScript API, opens the installed library in Chromium, writes a row, reloads and clicks Download. Native SQLite checks the downloaded file's integrity and reads the row.

The native consumer also checks that npm installs no framework peers. [Framework checks](../../scripts/check-frameworks.ts) install this same tarball in separate React 18 and 19, Vue, Angular, Solid and Svelte projects. Each imports its adapter in Node, compiles a typed notes app and runs Chromium against the installed files. Keep the Playwright traces in `tmp/release/*.zip` and copy the archive, SHA and integrity outside that directory before the publish command rebuilds it. SSR consumers need their own Next.js and Nuxt runs.

## 2. Publish from the release commit

Use the appropriate command and complete npm authentication in your browser.

| Version | Command                        | npm tag  |
| ------- | ------------------------------ | -------- |
| Stable  | `npm run package:publish`      | `latest` |
| Beta    | `npm run package:publish:beta` | `beta`   |

The command checks the version in the current checkout. It does not select a branch or change the version. If `main` still has a stable version, keep your work there and open the approved beta commit in a separate worktree. Replace `<beta-commit>` with the full SHA from the candidate review.

```sh
git worktree add --detach ../web-sqlite-beta <beta-commit>
cd ../web-sqlite-beta
git rev-parse HEAD
npm pkg get version
npm ci
npm run package:publish:beta -- --dry-run
```

Compare the printed commit and integrity with the retained candidate. Once authorized, run the beta command without `--dry-run` in this worktree. If npm returns `401`, use `npm login` and verify the account with `npm whoami`.

The command checks for an existing version or Git tag, reruns the local checks and publishes the exact archive it just tested. Keep this terminal open while npm processes the package. If npm still reports the previous version, the script shows the observed and expected versions and retries with up to five minutes of delays. Once the selected npm tag points to the expected version, a mismatched `gitHead` or SHA-512 integrity stops the release immediately. Only then does it create `v<version>` at the release commit and push that tag to `origin`. The script never moves a conflicting tag.

## 3. Recover after interruption

- **Before npm accepted the upload**, fix the reported issue. Commit any changes and rerun the publish command.
- **After npm accepted the upload**, keep the original checkout and archive. Run `npm run package:verify` from the same clean commit to retry the registry checks and finish tagging. This command cannot upload a package.
- **If the result is unclear**, first check `npm view web-sqlite-js@<version> version gitHead dist.integrity` and `npm view web-sqlite-js dist-tags`. Allow time for registry propagation. Investigate mismatched metadata or a conflicting tag before proceeding. Do not overwrite a tag or attempt to reuse a published version.

## 4. Rollback and site updates

If a published version has a defect, pin affected apps to a known working version after checking storage compatibility. Revert or fix the regression in Git, increment the patch or beta number and follow the same release process. Preserve existing user databases before switching storage layouts.

After a stable publish or recovery with `npm run package:verify`, the release script verifies npm and pushes the tag, then runs these commands locally. Configure Cloudflare credentials on the release machine. Beta releases and dry runs skip both commands.

```sh
npm run docs:update
npm run docs:deploy
```

The update command reads npm latest, checks the CDN and updates the VitePress dependency, lockfile and example pins. During release it also checks that latest matches the verified package. Deployment builds the site and uploads it to Cloudflare. Commit the resulting documentation changes separately. The main branch workflow also refreshes its copy before deployment.

If either docs command fails, retry the two commands above without publishing again. Check the practice database's `devTool.getInfo().libraryVersion` after deployment.

## 5. Release Notes

### 5.1 CHANGELOG.md

**Format**:

```markdown
# Changelog

## [1.2.0] - 2025-01-09

### Added

- Support for batch queries
- Performance optimizations

### Fixed

- Race condition in mutex queue
- Memory leak in worker

### Changed

- Improved error messages
- Updated dependencies

## [1.1.0] - 2025-01-08

### Added

- Initial release
```

### 5.2 Automatic Changelog

**Tool**: conventional-changelog

```bash
npm install -g conventional-changelog

# Generate changelog from commits
conventional-changelog -p angular -i CHANGELOG.md -s
```

**Commit Conventions**:

```bash
feat: add batch query support
fix: resolve race condition
docs: update API documentation
chore: upgrade dependencies
```

---

## 6. Versioning Strategy

### 6.1 Semantic Versioning

**Format**: `MAJOR.MINOR.PATCH`

- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

**Examples**:

| Version | Type  | Example Changes       |
| ------- | ----- | --------------------- |
| `2.0.0` | Major | Remove deprecated API |
| `1.2.0` | Minor | Add batch queries     |
| `1.1.1` | Patch | Fix memory leak       |

### 6.2 Breaking Changes

**When to increment MAJOR**:

- Remove or rename public API
- Change parameter types
- Change return types
- Change default behavior

Describe the upgrade steps for any breaking change in the release notes. Include backup instructions when the storage layout changes.

---

## Historical storage notes

The following section applies only to the 2.0 to 2.1 transition. For current storage layouts and backup requirements, see the [storage guide](../../vitepress-docs/storage.md).

### v2.1.0 Migration Guide

### Upgrading from v2.0.0 to v2.1.0

**Overview**: v2.1.0 introduces a flat OPFS structure and in-memory SQL storage. This guide helps you upgrade smoothly.

### What Changes?

**OPFS Structure**:

- **v2.0.0**: Nested directories (`0.0.1/db.sqlite3`, `migration.sql`, `seed.sql`)
- **v2.1.0**: Flat files (`0.0.1.sqlite3`, `0.0.2.dev.sqlite3`)

**Global Namespace API**:

- **v2.0.0**: `window.__web_sqlite.databases[name]` returns `DBInterface`
- **v2.1.0**: `window.__web_sqlite.databases[name]` returns `{migrationSQL, seedSQL, db}`

**SQL Storage**:

- **v2.0.0**: Migration/seed SQL stored in OPFS files
- **v2.1.0**: SQL stored in `Map<string, string>` in memory

### Automatic Migration

**Good News**: Existing v2.0.0 databases automatically migrate on first `openDB()` call!

**What Happens**:

1. Library detects v2.0.0 nested structure
2. Reads `migration.sql` and `seed.sql` files
3. Renames `db.sqlite3` to `{version}.sqlite3`
4. Removes SQL files and version directories
5. Populates in-memory SQL Maps
6. Continues normally with v2.1.0 structure

**No Data Loss**: All database content preserved during migration.

### Manual Steps Required

**If you access `window.__web_sqlite.databases` directly**:

```typescript
// v2.0.0 code (will break)
const db = window.__web_sqlite.databases["myapp.sqlite3"];
await db.query("SELECT * FROM users");

// v2.1.0 code (updated)
const dbRecord = window.__web_sqlite.databases["myapp.sqlite3"];
await dbRecord.db.query("SELECT * FROM users");

// Or access release configs
const migration = dbRecord.migrationSQL.get("0.0.1");
```

**If you inspect OPFS directly in DevTools**:

- Old structure: Look for version directories (`0.0.1/`, `0.0.2/`)
- New structure: Look for flat files (`0.0.1.sqlite3`, `0.0.2.sqlite3`)
- No `migration.sql` or `seed.sql` files in v2.1.0

### Rollback Procedure

**If you need to rollback to v2.0.0**:

```bash
# 1. Uninstall v2.1.0
npm uninstall web-sqlite-js

# 2. Install v2.0.0
npm install web-sqlite-js@2.0.0

# 3. Run your application
# Databases will auto-migrate back to v2.0.0 structure
```

**Note**: Databases auto-migrate both directions (v2.0.0 ↔ v2.1.0) automatically.

### Testing Before Production

**Recommended Testing Steps**:

1. **Backup Production Data** (if applicable)

   ```typescript
   // Export data before upgrade
   const db = await openDB("myapp");
   const data = await db.query("SELECT * FROM users");
   // Save to file or external storage
   ```

2. **Test in Development**

   ```bash
   npm install web-sqlite-js@latest
   npm test
   # Run your E2E tests
   ```

3. **Verify Database Access**

   ```typescript
   // Test global namespace access
   const dbRecord = window.__web_sqlite.databases["myapp.sqlite3"];
   console.log("Migration SQL:", dbRecord.migrationSQL);
   console.log("Seed SQL:", dbRecord.seedSQL);
   await dbRecord.db.query("SELECT * FROM users LIMIT 1");
   ```

4. **Check OPFS Structure**
   ```javascript
   // In DevTools Console
   const root = await navigator.storage.getDirectory();
   const dir = await root.getDirectoryHandle("myapp.sqlite3");
   for await (const entry of dir.values()) {
     console.log(entry.name); // Should see "0.0.1.sqlite3", not "0.0.1/"
   }
   ```

### Breaking Changes Summary

| Change                    | v2.0.0                            | v2.1.0                                        | Action Required   |
| ------------------------- | --------------------------------- | --------------------------------------------- | ----------------- |
| **Global Namespace Type** | `Record<string, DBInterface>`     | `Record<string, {migrationSQL, seedSQL, db}>` | Yes, update code  |
| **OPFS Structure**        | Nested directories                | Flat files                                    | No, auto-migrates |
| **SQL Files in OPFS**     | Yes (`migration.sql`, `seed.sql`) | No (in-memory Maps)                           | No, auto-migrates |
| **Hash Validation**       | Works with files                  | Works with Maps                               | No, unchanged     |

### Common Issues

**Issue**: `Cannot read property 'query' of undefined`

- **Cause**: Using old v2.0.0 access pattern
- **Fix**: Update to `dbRecord.db.query()` instead of `db.query()`

**Issue**: `migrationSQL is undefined`

- **Cause**: Database has no releases configured
- **Fix**: Check that `releases` array is passed to `openDB()`

**Issue**: Migration seems slow

- **Cause**: First migration from v2.0.0 takes time
- **Expected**: < 500ms for typical databases
- **Note**: One-time cost, subsequent opens are fast

### Additional Resources

- **Feature Spec**: `agent-docs/01-discovery/features/F-002-v2.1.0-flat-opfs-structure.md`
- **ADR-0008**: `agent-docs/04-adr/0008-auto-migration-strategy.md`
- **API Docs**: `agent-docs/05-design/01-contracts/01-api.md`

---

## References

### Internal Documentation

- [Build and Run Guide](./01-build-and-run.md) - Build workflow
- [ADR-0004: Release Versioning System](../04-adr/0004-release-versioning-system.md) - Database versioning

### External Resources

- [npm Publishing Guide](https://docs.npmjs.com/packages-and-modules/contributing-packages-to-the-registry)
- [Semantic Versioning](https://semver.org/)
- [Conventional Commits](https://www.conventionalcommits.org/)

---

## Navigation

**Previous**: [Observability Guide](./03-observability.md)

**Next**: [Specification Index](../00-control/00-spec.md)

**Up**: [Specification Index](../00-control/00-spec.md)
