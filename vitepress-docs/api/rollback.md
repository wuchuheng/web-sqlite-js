---
description: Reopen an existing SQLite version and learn which development files a rollback deletes.
---

# db.devTool.rollback

Reopen a previous version and **delete all newer development copies and their data**. Save any data you need from those copies before calling `rollback`. See [development versions](/releases#dev-versions).

`rollback(version: string, expectedVersion?: string): Promise<void>`

| Parameter          | Meaning                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `version`          | The latest release (`"0.0.0"` if there are no formal migrations) or an existing development copy above it. |
| `expectedVersion?` | The active version you reviewed. If supplied, it must match the active version when the request runs.      |

**Returns** a promise that resolves with no value once the target is active and cleanup succeeds or is skipped.

**Errors** include invalid or missing versions and attempts to roll back below the latest release.

## Before retrying

If the error says `Rolled back to …, but could not remove …`, the target is already active and the newer copies have been removed from version history. File cleanup stopped at the named file, so other files may also remain.

Check the active version with [`await db.devTool.getInfo()`](/api/get-info) and the remaining history with [`await db.devTool.getReleases()`](/api/get-releases). If the target is already active, calling `rollback` with that target skips both the switch and file cleanup.

## Example

The example creates a [development copy](/api/release) first. Compare the `dev` mode before rollback with the restored version `0.0.0` afterward.

<!--@include: ../.vitepress/api/DevelopmentCopy.md-->

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
