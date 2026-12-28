---
description: Test SQLite persistence in a real browser. Write a unique note once, reload without reseeding it and check the exported rows with a second SQLite reader.
---

# Did SQLite Really Save That Row?

_Web SQLite project experiment · 29 December 2026 · web-sqlite-js 2.6.1 · Chromium 143.0.7499.4_

A page shows “High tide” every time you load it. Does that prove the last save worked? Consider this startup sequence.

```sql
CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY, body TEXT);
INSERT OR IGNORE INTO notes VALUES(1, 'High tide');
SELECT body FROM notes;
```

Run it against a brand-new database and the result is already “High tide”. Even a browser that lost the whole file between visits could pass that test. The insert restores the evidence before the query checks it.

## Separate the two paths

![A submit writes a marker once, a reload reads it and a separate reader checks the downloaded file](/diagrams/reload-witness.svg)

Use a value the startup code cannot guess. A checkbox adds a second useful signal. If an update was lost but the first insert survived, the text will appear with the wrong state.

1. Open the [notes tutorial](/tutorials/notes) and launch **Field notes**. Use a fresh profile or a dedicated database in a local copy.
2. Pick a marker such as `Tide` followed by a new UUID. Save it once and mark it complete. Save `Open note` as a second row. Wait for the controls to become available.
3. Reload the page in the same tab. Leave the origin, profile and database name unchanged. Do not click Save again. The initial read should return both rows and one checkmark.
4. Choose **Completed** and click **Download**. Confirm that a file arrived before closing the tab.

![A new Tide marker shown after a real page reload alongside two other notes](/articles/marker.png)

This screenshot shows a practice run with existing data. An empty result is a reason to check the [origin and database name](/storage#local-storage) before trying another insert.

## Verify the file {#verify-the-file}

In a separate SQLite reader, open the downloaded file read-only. With the command-line shell, replace the path with the actual download name.

```sh
sqlite3 -readonly path/to/notes.sqlite3 "PRAGMA integrity_check; SELECT id, body, done FROM notes ORDER BY id;"
```

Look for `ok`, exactly one copy of your marker with `done = 1` and the open row with `done = 0`. The exported database contains the rows hidden by the UI filter too.

In a clean Chromium profile on `http://127.0.0.1:31994`, the project test used `tutorial-notes`. After a full page reload, the checked marker appeared once. Node's separate SQLite reader returned `ok` and these values from the downloaded file.

| body                                      | done |
| ----------------------------------------- | ---- |
| Tide e4382c6e-1a1f-4d44-9adf-916ec9e21ac8 | 1    |
| Open note                                 | 0    |

This checks one reload and one snapshot. It says nothing about [site-data eviction](/storage#retention-limits), availability on a second device or offline loading of the app itself. See [Snapshot lab](/tutorials/backup) for the difference between a live file and a saved copy.
