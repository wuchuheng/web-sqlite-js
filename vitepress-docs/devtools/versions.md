---
description: Read SQLite migration history in Chrome DevTools, preview a seed on a copy and choose which database file to download.
next:
  text: Missing database?
  link: /devtools/troubleshooting
---

# Migrations and files

Where did the first two users in the demo come from? Open the <a href="/#playground" target="_blank" rel="noopener noreferrer">automatic demo ↗</a>. If you see **Replay demo**, choose it first. Choose **Pause**, then open Chrome DevTools in the demo tab. Select **SQLite → local-playback → Migrations → 1.0.0**.

**Migration SQL** creates the `users` table. **Seed SQL** inserts `foo` and `bar` only if the table is empty. Choose **Config** to copy the recorded [`ReleaseConfig`](/api#releaseconfig). Selecting an older entry leaves **Current** on the version the app is using.

![The migration creates users and the seed supplies foo and bar in local-playback version 1.0.0.](/web-sqlite-migrations.png)

::: details Read the original SQL in the Chrome Console
Keep playback paused and run this in the page’s console.

```js
const db = window.sqlite["local-playback"];
const versions = await db.devTool.getReleases();
const migration = versions.find((entry) => entry.version === "1.0.0");
console.log(migration?.migrationSQL, migration?.seedSQL);
```

:::

The **Created** time shows when this browser recorded the version. Hover for the exact UTC time. The panel reads times from a read-only copy of the metadata file. A dash means the time is unavailable, for example when that file exceeds the 32 MiB automatic metadata limit.

## Try a change on a copy {#version-tools}

In the <a href="/#practice" target="_blank" rel="noopener noreferrer">Playground ↗</a>, choose **Try it live** if the automatic demo is running. In Chrome DevTools, select **SQLite → local-demo**. A new practice database starts at `0.0.0` with no migrations. The app created the `users` table with ordinary SQL. You can see its definition under **Tables → users → DDL**.

Open the **Development tools** wrench in **Migrations**. To test only the seed without creating a version, choose **Seed preview**. Enter this SQL, replacing `foo` with an existing username if you’ve renamed it.

```sql
UPDATE users
SET username = 'Test'
WHERE username = 'foo';
```

Choose **Preview seed**. The preview runs the SQL on an in-memory copy of the current database, skips any migration draft and discards the copy even if the SQL fails. Check **Tables → users**. The original name should still be there, and **Migrations** should show no new version.

### Create a development version

For a change you want to test across reloads, choose **New version**. Enter a higher version, migration SQL and an optional seed. Choose **Review changes**, then **Create and switch**. The app starts using a persistent development copy.

### Roll back

**Save any data you need first.** Rollback reopens the target version and deletes every newer development copy and its rows. You can return to an earlier development version or the latest formal release. For `local-demo` with no formal migrations, the original version is `0.0.0`.

Select the target and choose **Review rollback**. Check which versions will be deleted before choosing **Confirm rollback**.

To ship a tested change, return to the latest formal release and [add the migration to the app’s releases](/releases#ship-a-migration).

## Find the active file {#find-the-active-file}

Select `local-demo` in the SQLite panel and expand `versions/` in **OPFS**. On a fresh practice database, **Current** marks `0.0.0.sqlite3`. If you create development version `0.0.1`, the marker moves to `0.0.1.dev.sqlite3`. The **System** file, `metadata.sqlite3`, stores version history.

Click a SQLite filename or choose **Preview data** in **Migrations** to open a **read-only copy**. Browse **Tables**, run a SELECT in **Query** or open **Log** to see this preview’s queries. Close and reopen the preview to see later changes.

To read the version history, preview `metadata.sqlite3` and open **Tables → release**. Choose **DDL** to see how the table is defined. The panel opens files up to 32 MiB in memory. For a larger file, pause writes, download it and inspect it locally.

## Which download do I need? {#download}

**Pause writes before downloading a file from the panel.** Each download copies one file from browser storage. Save metadata or previous versions separately if you need them.

- **The active database** — Select the database in the panel and choose **Export**. For the automatic demo, you might see `local-playback-1.0.0.sqlite3`.
- **A specific file** — Choose **Download** beside the OPFS entry to preserve its original name.

For a snapshot from your own app, use [`db.export()`](/api/export). The Playground’s **Download database** button calls [`db.download()`](/api/download).

Keep the downloaded files private. [Verify your backup](/backup) before relying on it.
