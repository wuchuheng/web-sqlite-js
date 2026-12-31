---
description: Test SQLite persistence in a real browser. Write a unique note once, reload without reseeding it and check the exported rows with a second SQLite reader.
---

# Did SQLite Really Save That Row?

A page shows “High tide” every time you load it. Does that prove the last save worked? Consider this startup sequence.

```sql
CREATE TABLE IF NOT EXISTS notes(
  id INTEGER PRIMARY KEY,
  body TEXT
);
INSERT OR IGNORE INTO notes VALUES(1, 'High tide');
SELECT body FROM notes;
```

Run it against a brand-new database and the result is already “High tide”. The insert supplies the very row we’re looking for. Even a browser that lost the whole file between visits could pass this test.

## Give the page something it can’t guess {#separate-the-two-paths}

This example shares the `tutorial-notes` database with the [notes tutorial](/tutorials/notes). It reads existing notes on startup and only inserts a note when you submit the form.

Enter a short sample phrase you’ve never used here. Choose **Save** once, then tick the box beside your phrase.

<LiveExample src="/labs/notes.html" name="Test a reload" />

Wait for the checkmark to come back. Reload this page in the same tab. Leave **Save** and the checkboxes alone so you don’t repeat either write.

Under **All notes**, can you find your phrase? Is its box still checked? If the phrase is missing, check the [origin and database name](/storage#local-storage) before trying another insert. If the phrase is there but its box is empty, investigate the checkbox update.

In this earlier run, the test phrase starts with “Tide e4382c6e”. Does the checkmark belong to that row?

![“Check the lighthouse lens” is checked. “Record the tide at noon” and the test phrase starting with “Tide e4382c6e” are unchecked.](/articles/marker.png)

Only the lighthouse note is checked. The list shows the test phrase, but it doesn’t show the update to that row.

## Verify the saved file {#check-what-the-filter-hides}

The page can show a cached list. To check the file itself, choose **Download** after reloading and wait for the file to arrive. Keep it private. It contains the entire main database, including [notes hidden by a filter](/tutorials/notes#step-3).

Your phrase is the marker you’ll look for in the downloaded file.

![Save the phrase once, look for it after reload, then export the database and check for the same phrase in the file.](/diagrams/reload-witness.svg)

## Read the file independently {#verify-the-file}

Open the downloaded database read-only in a separate SQLite reader. With the SQLite command-line shell, replace the path with the actual download name.

```sh
sqlite3 -readonly path/to/notes.sqlite3 "
  PRAGMA integrity_check;
  SELECT id, body, done FROM notes ORDER BY id;
"
```

Look for `ok` from `integrity_check`. That tells you SQLite found no integrity problems. To see which notes survived, read the `SELECT` results.

- For the **reload test**, your phrase should appear exactly once with `done = 1`. If it appears with `done = 0`, the file contains the note but shows it as unchecked.
- For the **notes tutorial**, look for both reminders, even if you downloaded with **Completed** selected. The lighthouse note should have `done = 1` and the unchecked tide reminder should have `done = 0`.

If the file shows the expected text and checkbox state after reload, you’ve verified that both survived in this browser. Another device has its own storage, and [clearing site data](/storage#retention-limits) can remove the browser’s copy. To see which edits your download preserves, try [Snapshot lab](/tutorials/backup).
