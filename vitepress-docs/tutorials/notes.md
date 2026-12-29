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

Use sample data and keep the downloaded file private. This notebook has its own database, so add your reminders here even if you’ve tried [the three-step version](/tutorials/steps).

<TutorialSteps name="Field notes" src="/labs/notes.html" :steps="steps">

<template #excerpt="{ step }">

<div v-show="step === 1">

<<< ../public/labs/notes.html#part-1{js}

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

</TutorialSteps>

## Check the result

In [Filter & export](#step-3), `Completed` sets `filter.value` to `"1"`. Here’s how the page decides which reminders to display.

<<< ../public/labs/notes.html#part-3{js}

[`db.query`](/api/query) takes the SQL and two bound values. The first `?` checks for `"all"`. Otherwise the second matches `done`, using `"0"` for open notes or `"1"` for completed ones. The promise resolves to an array of matching rows. Only those rows go into the list.

Compare that with the **Download** handler.

<<< ../public/labs/notes.html#download{js}

The filter belongs to the query. [`db.download()`](/api/download) copies the whole database, including hidden rows. Its promise resolves when the browser receives the request. Check your downloads to confirm the file arrived.

[Open the file in a SQLite reader](/blog/sqlite-after-reload#verify-the-file). Look for the lighthouse note with `done = 1` and the tide reminder with `done = 0`. Earlier notes will be in the file too. Select **All notes** in the app to compare.

![A checked lighthouse reminder and an open tide reminder with All notes selected](/articles/notes.png)

## Build the form and its database

Try saving the same reminder twice. You’ll get two rows. How does the app know which one you checked?

### Save a reminder

[Save a note](#step-1) takes `text` from the input. Each submission passes the trimmed string as a [bound value](/essentials#parameter-binding).

<<< ../public/labs/notes.html#save{js}

[`db.exec`](/api/exec) returns a promise for write metadata. The handler waits for success before clearing the field and selecting **All notes**. Each insert gets its own ID and a `done` flag of zero.

### Update just one row

[Check it off](#step-2) attaches a handler to each box. Look at the second value in the array.

<<< ../public/labs/notes.html#part-2{js}

The first value sets the new flag. The second supplies the ID for `WHERE id = ?`, so the other reminder stays untouched even when its text matches. The arrow function returns the write promise to `refresh`. Once it resolves, the helper runs the filtered query again.

![Save or tick commits a change, SELECT repaints the list and a reload reopens the same file](/diagrams/save-reload.svg)

With **Open** selected, checking a reminder should make it disappear. Switch to **Completed** to see it again. In [Web SQLite DevTools](/devtools), inspect **tutorial-notes → Tables → notes** for the same ID.

See how [Vue’s template](/frameworks/vue#query) and [Solid’s list](/frameworks/solid#query) display a refreshed query in a framework. The download here uses the plain JavaScript connection.

## Try a failed save

Enter spaces and choose **Save**. The form rejects the empty text before calling SQLite. If a database operation fails, reload to run `refresh()` without a write. Check the list before submitting again. An insert can succeed even when the next read fails.

## Set up a local copy

<a href="/labs/notes.html" download="index.html">Download the complete index.html</a> or <a href="/labs/notes.html" target="_blank" rel="noopener">open Field notes in its own tab</a>. Your local copy uses its own storage.

<!--@include: ./_setup.txt-->

For a clean run on the same server, change `tutorial-notes` in your copy to a fresh database name. Keep the old name so you can return to that file.

Next, [save several tasks in one transaction](/tutorials/todos).
