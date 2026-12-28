---
description: Export a browser SQLite database twice, compare the rows with an independent SQLite reader and distinguish temporary preview links from saved files.
---

# Keep two snapshots of a draft

<a href="/labs/backup.html" target="_blank" rel="noopener">Open Snapshot lab</a>. Save a first draft, take a snapshot and keep writing. You can download the first file after the second edit and still see the old rows.

![Snapshot lab shows Draft and Published in the database above two file links with matching sizes](/articles/snapshots.png)

The byte counts can match even though the rows differ. SQLite allocates space in pages. Check the contents before trusting a backup.

## Set up a local copy

<!--@include: ./_setup.txt-->

For an independent check, also have the SQLite command-line shell or a desktop SQLite reader ready.

## Capture one point in time

Save <a href="/labs/backup.html" download="index.html">the complete index.html</a> or copy the source below.

<details>
<summary>View index.html</summary>

<<< ../public/labs/backup.html

</details>

1. The form appends a [bound revision](/essentials#parameter-binding) to `revisions`. Wait for **Take snapshot** to become available again after each save.
2. The button awaits [`db.export()`](/api#db-export) after the commit. It gets a browser `File` containing the active database. The file can include other tables too. Treat it as private.
3. `URL.createObjectURL(file)` gives that file a link for this document. Follow each link to save it. Keep this exercise to a few snapshots. A longer-lived app should revoke each object URL when it removes that link.

![The first export contains only A. A second commit adds B to the active file and to the next export](/diagrams/snapshot.svg)

The first file stays fixed while your database continues to change.

## Compare the downloads

On an empty run, save `Draft` and click **Take snapshot**. Save `Published` and take another. Now follow both links, confirm that the files reached disk and rename the downloads `first.sqlite3` and `second.sqlite3`. Run these commands in that directory.

```sh
sqlite3 -readonly first.sqlite3 "PRAGMA integrity_check; SELECT body FROM revisions ORDER BY id;"
sqlite3 -readonly second.sqlite3 "PRAGMA integrity_check; SELECT body FROM revisions ORDER BY id;"
```

Each integrity check should return `ok`. The first query returns only `Draft`. The second returns `Draft` and `Published`. With your own data, check for a distinctive revision and the expected count.

## Lose a link safely

Try saving `Published` again. The unique title constraint rejects it. After saving both downloads, reload the page. The two links disappear, while the two revisions remain. A temporary link alone cannot protect you from losing site data.

To repeat, change `tutorial-backup` to a new name in your copy. Keep the original files. This exercise verifies exported data only. For a one-click save request, see [`db.download()`](/api#db-download).
