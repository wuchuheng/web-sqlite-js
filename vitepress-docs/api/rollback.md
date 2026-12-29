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

**Errors** include invalid or missing versions and attempts to roll back below the latest release.

## Before retrying

If the error says `Rolled back to …, but could not remove …`, the version switch already committed. The error identifies a file that the library could not delete.

Check the active version with [`await db.devTool.getInfo()`](/api/get-info) and the remaining history with [`await db.devTool.getReleases()`](/api/get-releases). If the target is already active, calling `rollback` again with that target will skip the file cleanup.

## Example

The example creates a [development copy](/api/release) first. Compare the `dev` mode before rollback with the restored version `0.0.0` afterward.

<!--@include: ../.vitepress/api/DevelopmentCopy.md-->

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
