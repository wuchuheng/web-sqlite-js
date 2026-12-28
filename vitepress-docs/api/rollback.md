---
description: Reopen an existing SQLite version and learn which development files a rollback deletes.
---

# db.devTool.rollback

Reopen a previous version and **delete all newer development copies and their data**. See [development versions](/releases#dev-versions).

`rollback(version: string, expectedVersion?: string): Promise<void>`

| Parameter          | Meaning                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `version`          | Existing target version at or above the latest release. Use `"0.0.0"` if the app has no formal migrations. |
| `expectedVersion?` | Version you reviewed before confirming. The request fails if the active version has since changed.         |

**Returns** a promise that resolves with no value after switching to the target.

**Errors** include invalid or missing versions and attempts to roll back below the latest release. If cleanup fails after the switch, check `getInfo()` and `getReleases()` before retrying. The rollback may have committed before the error.

## Example

<!--@include: ../.vitepress/api/DevelopmentCopy.md-->

The [release](/api/release) creates a development copy first. Check [version history](/api/get-releases) before deleting any copies.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
