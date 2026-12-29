---
description: Test SQLite persistence in a real browser. Write a unique note once, reload without reseeding it and check the exported rows with a second SQLite reader.
---

# Did SQLite Really Save That Row?

A page shows “High tide” every time you load it. Does that prove the last save worked? Consider this startup sequence.

```sql
CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY, body TEXT);
INSERT OR IGNORE INTO notes VALUES(1, 'High tide');
SELECT body FROM notes;
```

Run it against a brand-new database and the result is already “High tide”. The insert supplies the very row we’re looking for. Even a browser that lost the whole file between visits could pass this test.

## Give the page something it can’t guess {#separate-the-two-paths}

Make up a short phrase you’ve never used here. Save it once in the form below and tick its checkbox. Use sample text. This example shares a database with the [notes tutorial](/tutorials/notes).

<LiveExample src="/labs/notes.html" name="Test a reload" />

Wait for the checkmark to come back. Now reload this page in the same tab. Leave **Save** alone.

Can you find your phrase in the list? Is it still checked? The phrase tests the first write. The checkmark tests a later update. If you see the phrase without the checkmark, you already know which operation to investigate.

Look closely at this earlier run. There’s a Tide note and there’s a checkmark. Do they belong to the same row?

![Only Check the lighthouse lens is checked. The Tide marker at the bottom is unchecked.](/articles/marker.png)

Only the lighthouse note is checked. In your run, verify the box beside **your own phrase**. If that row is missing, check the [origin and database name](/storage#local-storage) before trying another insert.

## Check what the filter hides

Here’s a second way to check your work. Save another note called `Open note` and leave it unchecked. Choose **Completed**. You should see your first phrase while the new note disappears.

Will the download contain both? The file includes the whole database, even rows hidden by the filter. Keep the copy private. Choose **Download** and check that the file arrived before closing the tab.

Follow your phrase from the form into a separate reader.

![A submit writes a marker once, a reload reads it and a separate reader checks the downloaded file](/diagrams/reload-witness.svg)

## Read the file independently {#verify-the-file}

Open the downloaded database read-only in a separate SQLite reader. With the SQLite command-line shell, replace the path with the actual download name.

```sh
sqlite3 -readonly path/to/notes.sqlite3 "PRAGMA integrity_check; SELECT id, body, done FROM notes ORDER BY id;"
```

Look for `ok`, then find the rows you saved. Your phrase should appear once with `done = 1`. The unchecked `Open note` should have `done = 0`.

::: details Compare with a clean run

On 29 December 2026 we tried this with Web SQLite 2.7.0 in a fresh Chromium 143 profile. We gave the note a unique suffix so we could spot a duplicate. After a page reload, Node’s SQLite reader returned `ok` and found these two rows in the downloaded file.

| body                                      | done |
| ----------------------------------------- | ---- |
| Tide d3745d52-4428-4946-af07-fb4d3777c171 | 1    |
| Open note                                 | 0    |

:::

You now know the note survived a reload in this browser. Another device has its own storage, and [clearing site data](/storage#retention-limits) can remove this copy. To see which edits your download preserves, try [Snapshot lab](/tutorials/backup).
