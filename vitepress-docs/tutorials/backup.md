---
description: Export a browser SQLite database twice, compare the rows with an independent SQLite reader and distinguish temporary preview links from saved files.
---

<script setup>
import TutorialSteps from "../.vitepress/theme/components/TutorialSteps.vue"

const steps = [
  { name: "Save a draft", text: "Save “Draft”. Wait for it to appear beside “In SQLite”. If you already see it, pick a fresh title for each revision." },
  { name: "Take snapshots", text: "Choose Take snapshot. Now save “Published” and take a second snapshot. Wait for both links. How do the file sizes compare?" },
  { name: "Check the files", text: "Save Snapshot 1 as first.sqlite3 and Snapshot 2 as second.sqlite3. Verify both downloads before reloading. Run the commands below in their folder with the SQLite shell." },
]
</script>

# Keep two snapshots of a draft

Save a draft, take a snapshot and keep editing. Take another snapshot when you publish. If you download both files now, will the first one still hold just the draft?

Keep the app open until you’ve downloaded both files. **Reload** removes the links. Use sample text and keep the files private because a snapshot can include other tables too.

<TutorialSteps name="Snapshot lab" src="/labs/backup.html" :steps="steps">

<template #excerpt="{ step }">

<div v-show="step === 1">

<<< ../public/labs/backup.html#part-1{js}

</div>

<div v-show="step === 2">

<<< ../public/labs/backup.html#part-2{js}

</div>

<div v-show="step === 3">

```sh
sqlite3 -readonly first.sqlite3 "PRAGMA integrity_check; SELECT body FROM revisions ORDER BY id;"
sqlite3 -readonly second.sqlite3 "PRAGMA integrity_check; SELECT body FROM revisions ORDER BY id;"
```

</div>

</template>

<template #html>

<<< ../public/labs/backup.html

</template>

<template #css>

<<< ../public/labs/field.css

</template>

</TutorialSteps>

## Compare the downloads

The **In SQLite** line shows the open database. Each link points to a snapshot taken at the moment you clicked **Take snapshot**. The browser may suggest the same name twice, so use a different name for each download.

Choose [Check the files](#step-3) for the two commands. Run them in the folder where you saved `first.sqlite3` and `second.sqlite3`, or open each file read-only in a desktop SQLite reader and inspect `revisions`.

Both integrity checks should report `ok`. On a fresh run the first file contains only `Draft`. The second contains `Draft` and `Published`. If you used your own names, look for the new revision in the second file alone.

Here both links show 24,576 bytes. SQLite allocates space in pages. A second row can fit in space the file already has.

![Snapshot lab with Draft and Published in the active database and two links showing 24,576 bytes each](/articles/snapshots.png)

## Capture one point in time

### Save the first revision

[Save a draft](#step-1) trims the input and passes a callback to the page’s `run` helper. With `Draft` in the field the binding is `["Draft"]`.

<<< ../public/labs/backup.html#save{js}

[`db.exec`](/api/exec) resolves with write metadata. The callback waits for success before clearing the field. Then `run` reads the rows for **In SQLite**.

<<< ../public/labs/backup.html#part-3{js}

[`db.query`](/api/query) resolves with an array such as `[{ body: "Draft" }]`. If the insert fails, the helper displays the error and skips this read. Use a fresh title for each revision. The table rejects duplicates.

### Take the snapshot

Wait for **Take snapshot** to become available. The [second step](#step-2) runs a different callback on that same connection.

<<< ../public/labs/backup.html#snapshot{js}

Wait for any transaction to finish, then call [`db.export()`](/api/export). It copies the main database into a browser `File`. The link uses `file.name` as the suggested download name and shows `file.size` in bytes.

Follow `Draft` as A and `Published` as B. The next insert changes the live database while the first file stays as it was.

![The first export contains A. A second commit adds B to the active database and the next export](/diagrams/snapshot.svg)

To compare the current revisions with the files, inspect **tutorial-backup → Tables → revisions** in [Web SQLite DevTools](/devtools). If a read failed after a write, check the saved rows before submitting again. Save any existing snapshots before reloading.

## Lose a link safely

Once both files are safely on disk, choose **Reload**. The revisions come back. The links disappear.

`URL.createObjectURL(file)` created each link for the lifetime of the page. In a longer-lived app, revoke each URL when you remove the link. Your downloaded files are independent of those URLs.

Using [Svelte](/frameworks/svelte#exec) or [Vue](/frameworks/vue#exec)? Wait for the save to finish before taking a snapshot. A refresh only updates the list on screen.

## Set up a local copy

<a href="/labs/backup.html" download="index.html">Download the complete index.html</a> or <a href="/labs/backup.html" target="_blank" rel="noopener">open Snapshot lab in its own tab</a>.

<!--@include: ./_setup.txt-->

The table requires a unique title for each revision. To repeat the experiment, use fresh titles or change `tutorial-backup` to a new database name in your copy. For a download button that skips the temporary links, see [`db.download()`](/api/download).
