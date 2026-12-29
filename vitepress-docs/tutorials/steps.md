---
description: Build a SQLite notebook in three working HTML versions. Read a local table, save a reminder and check it off without losing changes on reload.
---

<script setup>
import TutorialSteps from "../.vitepress/theme/components/TutorialSteps.vue"

const steps = [
  { name: "Read notes", text: "This version can only read. On a first visit, look for “No notes yet.” Choose Save a note to add a form." },
  { name: "Save a note", text: "If “Pack the map” is missing, type it and choose Save. Once it’s in the list, choose Mark done." },
  { name: "Mark done", text: "Check your note if it’s still open. Wait for the checkmark, then go back to step 2. The checkbox disappears. Did you lose the checkmark? Return here to find out." },
]
</script>

# Build Field notes in three steps

Start with a page that reads a list. Add a form, then a checkbox. Switch back a step and the checkbox disappears. Did the browser forget you checked the note?

Try the three versions below. They share one SQLite file in this browser. **This step** shows the code that changed.

<TutorialSteps name="Field notes" :steps="steps">

<template #excerpt="{ step }">

<div v-show="step === 1">

<<< ../public/steps/1.html#step{js}

</div>

<div v-show="step === 2">

<<< ../public/steps/2.html#step{js}

</div>

<div v-show="step === 3">

<<< ../public/steps/3.html#step{js}

</div>

</template>

<template #html="{ step }">

<div v-show="step === 1">

<<< ../public/steps/1.html

</div>

<div v-show="step === 2">

<<< ../public/steps/2.html

</div>

<div v-show="step === 3">

<<< ../public/steps/3.html

</div>

</template>

<template #css>

<<< ../public/labs/field.css

</template>

</TutorialSteps>

## How does the note get back on screen?

Return to [Mark done](#step-3) and choose **Reload**. Your checkmark should come back. To see why, follow one reminder through the three versions.

### Read notes

Every version calls [`openDB`](/api/open-db) with the same name. The first call creates the database. Later visits reopen it. Use the returned connection, `db`, to run SQL.

<<< ../public/steps/1.html#open{js}

::: details Where does the table come from?
Before the first read, `connect()` waits for SQLite to create `notes` if it doesn’t exist. Each note gets an ID. New notes start with `done = 0`.

<<< ../public/steps/1.html#schema{js}

If setup fails after opening, the app closes the connection and rethrows the error. Otherwise it reuses the connection until `pagehide`.
:::

All three versions run the same read. [`db.query`](/api/query) takes the SQL and returns a promise for an array of objects, one per matching row.

<<< ../public/steps/1.html#read{js}

On a fresh run, `[]` tells the app to show **No notes yet.** After one save, you might get `[{ id: 1, body: "Pack the map", done: 0 }]`. That ID will matter when you check the box.

### Save a note

[Step 2](#step-2) reads and trims the input. With `text` set to `"Pack the map"`, the submit handler passes a write to the page’s own `refresh` helper.

<<< ../public/steps/2.html#save{js}

[`db.exec`](/api/exec) puts the text in place of `?` as a bound value. Its result tells you how many rows changed. To display the reminder itself, `refresh` waits for the write and reads the list again.

<<< ../public/steps/2.html#refresh{js}

On reload, `refresh()` has no `action`. The optional call skips the write. If a write rejects, the helper catches the error and skips the read. Reload to check the stored row before trying another save.

### Mark done

The [last version](#step-3) reads the same row and sets `box.checked = row.done === 1`. When you tick the box, the handler remembers the new value, then shows the previous checkmark until the database catches up.

<<< ../public/steps/3.html#step{js}

The two placeholders take values in order. `[1, row.id]` checks this note and `[0, row.id]` clears it. Both versions of the form read `done`, but only step 3 builds a checkbox from it.

![A tick changes the row in SQLite. A fresh query rebuilds the list and a reload reads the same file.](/diagrams/save-reload.svg)

Open [Web SQLite DevTools](/devtools) in step 2 and find **lesson-field-notes → Tables → notes**. The `done` column still holds your choice.

Building this with a framework? Compare the submit handler and explicit query refresh in [React](/frameworks/react#exec) or [Vue](/frameworks/vue#exec).

## Run a step locally

**This step** highlights the code that changed. For the complete app, copy **index.html** and **field.css** for the step you want into one folder. Change the stylesheet path in the HTML to `./field.css`. Start the [local server with isolation headers](/tutorials/notes#set-up-a-local-copy).

Your local server has its own storage. Save a sample note there before switching HTML versions. Keep the same address and browser profile to see it again.

Ready to filter the list? [Explore the finished notebook](/tutorials/notes). It opens a separate file, `tutorial-notes`, so you’ll start by adding two reminders.
