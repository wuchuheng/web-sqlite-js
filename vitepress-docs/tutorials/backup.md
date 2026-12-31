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

<<< ../public/labs/backup.html#save{js}

</div>

<div v-show="step === 2">

<<< ../public/labs/backup.html#part-2{js}

</div>

<div v-show="step === 3">

```sh
sqlite3 -readonly first.sqlite3 "
  PRAGMA integrity_check;
  SELECT body FROM revisions ORDER BY id;
"
sqlite3 -readonly second.sqlite3 "
  PRAGMA integrity_check;
  SELECT body FROM revisions ORDER BY id;
"
```

</div>

</template>

<template #html>

<<< ../public/labs/backup.html

</template>

<template #css>

<<< ../public/labs/field.css

</template>

<template #explanation="{ step }">

<div v-show="step === 1">

**Look at In SQLite.** The form trims the title and binds it to the insert. Once [`db.exec`](/api/exec) succeeds, the handler clears the input and reads the saved revisions.

<<< ../public/labs/backup.html#part-3{js}

A duplicate title fails before that read. If a read fails after a successful write, check **tutorial-backup → Tables → revisions** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">DevTools ↗</a> before submitting again.

</div>

<div v-show="step === 2">

**What did each link capture?** After the write finishes, [`db.export()`](/api/export) returns a browser `File` containing the main database. Each link shows `file.size` in bytes. The browser may suggest the same filename twice. Give the downloads different names.

Follow the draft as A and the published revision as B. The second save changes the live database. Snapshot 1 still contains only the earlier data.

![The first snapshot contains A. The next save adds B to the database and the second snapshot.](/diagrams/snapshot.svg)

</div>

<div v-show="step === 3">

**Compare the rows.** Both checks should return `ok`. On a fresh run, the first file contains `Draft`. The second has both `Draft` and `Published`. You can also open each file read-only in a desktop SQLite reader and inspect `revisions`.

Here both links show 24,576 bytes. SQLite allocates space in pages, so a second row can fit in space the file already has.

![Two links of the same size and two saved revisions.](/articles/snapshots.png)

</div>

</template>

</TutorialSteps>

## Compare the downloads

Use the commands in [Check the files](#step-3) in the folder containing your downloads. Find the most recent revision. It should appear only in the second file.

## Lose a link safely

Once both files are safely on disk, choose **Reload**. The revisions come back. The links disappear.

`URL.createObjectURL(file)` created each link for the lifetime of the page. In a longer-lived app, revoke each URL when you remove the link. Your downloaded files are independent of those URLs.

Using [Svelte](/frameworks/svelte#exec) or [Vue](/frameworks/vue#exec)? Wait for the save to finish before taking a snapshot. A refresh only updates the list on screen.

## Set up a local copy

<a href="/labs/backup.html" download="index.html">Download the complete index.html</a> or <a href="/labs/backup.html" target="_blank" rel="noopener">open Snapshot lab in its own tab</a>.

<!--@include: ./_setup.txt-->

The table requires a unique title for each revision. To repeat the experiment, use fresh titles or change `tutorial-backup` to a new database name in your copy. For a download button that skips the temporary links, see [`db.download()`](/api/download).
