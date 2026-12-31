---
description: Create a local development version and inspect the changed schema before publishing an app migration.
---

# db.devTool.release

Try a migration on a local copy of the active database. `release` runs the migration and optional seed on the copy. On success, the copy becomes active and stays active when you reopen the database with the same configuration.

`release(input: ReleaseConfig, expectedVersion?: string): Promise<void>`

| Parameter          | Meaning                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------- |
| `input`            | A [release configuration](/api#releaseconfig) with a version higher than the active one. |
| `expectedVersion?` | Pass the version you reviewed to reject the request if the active version differs.       |

**Returns** a promise that resolves with no value after the new version becomes active.

**Errors** include invalid versions, a version at or below the active version and failed SQL.

## Example

The first log shows `dev`, confirming that the app switched to the copy. To inspect the new table, add `console.table(await db.query("PRAGMA table_info(draft)"))` just after that log. Look for a column named `body` with type `TEXT`.

The example calls [`rollback`](/api/rollback) in `finally`, so the final log shows the original version, `0.0.0`.

<!--@include: ../.vitepress/api/DevelopmentCopy.md-->

If you kept a development copy, save any data you need from it, then [roll back to the latest release](/releases#ship-a-migration). Before adding the migration, close the connection if it’s still open. To make the tested change available to every installation, add it to the [migration history](/releases#usage) supplied to `openDB`.

[All methods](/api#dbinterface) · [Set up your app](/getting-started#setup-http-headers)
