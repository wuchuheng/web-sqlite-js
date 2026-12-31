---
description: Build a local notes app in plain HTML with Web SQLite. Complete and filter notes, reload the page and export every row to a SQLite file.
---

<script setup>
import TutorialSteps from "../.vitepress/theme/components/TutorialSteps.vue"

const steps = [
  { name: "Save a note", text: "Save “Check the lighthouse lens”. Then save “Record the tide at noon”. If you’ve used these names before, add a fresh word to each." },
  { name: "Check it off", text: "Tick the lighthouse note and wait for the checkmark to return. Choose Reload. Find both reminders again. Which one is checked?" },
  { name: "Filter & export", text: "Choose Completed. The tide reminder disappears. Choose Download and check that a .sqlite3 file arrived. How many of your two reminders made it into the file?" },
]
</script>

# Build a notes app that remembers a checkmark

Save two reminders, check one off and reload the page. Then choose **Completed** to hide the open reminder. Will **Download** still include both?

Use sample data and keep the downloaded file private. This notebook uses a different database from [the three-step version](/tutorials/steps), so add your reminders here.

<TutorialSteps name="Field notes" src="/labs/notes.html" :steps="steps">

<template #excerpt="{ step }">

<div v-show="step === 1">

<<< ../public/labs/notes.html#save{js}

</div>

<div v-show="step === 2">

<<< ../public/labs/notes.html#part-2{js}

</div>

<div v-show="step === 3">

<<< ../public/labs/notes.html#part-3{js}

<<< ../public/labs/notes.html#download{js}

</div>

</template>

<template #html>

<<< ../public/labs/notes.html

</template>

<template #css>

<<< ../public/labs/field.css

</template>

<template #explanation="{ step }">

<div v-show="step === 1">

**What did Save change?** Each successful save adds a row with its own ID. The form passes your text separately from the SQL as a [bound value](/essentials#parameter-binding). Once [`db.exec`](/api/exec) succeeds and the app reads the list again, you should see an empty field and your new reminder under **All notes**.

Both reminders start with `done = 0`. If two notes have the same text, how will the checkbox know which one you meant?

</div>

<div v-show="step === 2">

**Of your two reminders, only the lighthouse note should be checked after reload.** The first `?` takes the new value, `1` for checked or `0` for open. The second takes the note’s ID, so even two identical reminders can have different checkmarks.

The app shows the old checkmark until it reads the saved change. Follow the ID through the write and the next read.

![A checkbox updates one row. The app reads the list again and reload opens the same file.](/diagrams/save-reload.svg)

</div>

<div v-show="step === 3">

**Both reminders are in the file.** The filter changes which rows [`db.query`](/api/query) returns. The first placeholder tests for `"all"`. Otherwise the second matches `done`. **Completed** shows all notes with `done = 1`, including the lighthouse reminder. The tide reminder stays in the database with `done = 0`.

[`db.download()`](/api/download) copies the entire main database, including earlier notes. Its promise resolves when the library sends the request, even if the browser blocks it. Once the file arrives, [open the file independently](/blog/sqlite-after-reload#verify-the-file). Look for the lighthouse note with `done = 1` and the tide reminder with `done = 0`.

Back in **Field notes**, choose **All notes** to compare the two reminders.

![The lighthouse reminder is checked and the tide reminder is open.](/articles/notes.png)

</div>

</template>

</TutorialSteps>

## Check the result

In <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>, open **tutorial-notes → Tables → notes**. Note the tide reminder’s ID and check that `done = 0`.

In **Field notes**, choose **Open** and tick the tide reminder. It disappears from **Open**. Switch to **Completed** to find it again. In DevTools, choose **Refresh rows**. The same ID should now have `done = 1`.

## Try a failed save

Enter spaces and choose **Save**. The form rejects the empty text before calling SQLite.

If you see an error after submitting a valid note, the insert may have succeeded even if the next read failed. Choose **Reload** to run `refresh()` without a write. Check **All notes** and submit again only if the note is missing.

## Set up a local copy

To try the hosted version without setting up a server, <a href="/labs/notes.html" target="_blank" rel="noopener">open Field notes in its own tab</a>.

<a href="/labs/notes.html" download="index.html">Download the complete index.html</a> and follow the [plain HTML server setup](/deployment#static-html) to serve it with both isolation headers. Your local copy uses its own storage.

<!--@include: ./_setup.txt-->

For a clean run on the same server, change `tutorial-notes` in your copy to a fresh database name. Keep the old name so you can return to that file.

Next, [save several tasks in one transaction](/tutorials/todos).
