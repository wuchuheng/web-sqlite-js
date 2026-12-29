---
description: Create a local development version and inspect the changed schema before publishing an app migration.
---

# db.devTool.release

Create a development copy, run the migration and optional seed, then switch to the copy. Reopening with the same configuration restores the development copy. [Roll back before shipping a new app migration](/releases#ship-a-migration).

`release(input: ReleaseConfig, expectedVersion?: string): Promise<void>`

| Parameter          | Meaning                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| `input`            | A [release configuration](/api#releaseconfig) with a version higher than the active one.           |
| `expectedVersion?` | Version you reviewed before confirming. The request fails if the active version has since changed. |

**Returns** a promise that resolves with no value after the new version becomes active.

**Errors** include invalid versions, a version at or below the latest version and failed SQL.

## Example

Watch for `dev` in the console. That confirms the app switched to the new copy. This example deliberately calls [`rollback`](/api/rollback) in `finally`, so the second log shows the original version, `0.0.0`.

<!--@include: ../.vitepress/api/DevelopmentCopy.md-->

To make a tested change available to every installation, add it to the [migration history](/releases#usage) supplied to `openDB`.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
