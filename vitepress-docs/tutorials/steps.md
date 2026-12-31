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

<<< ../public/steps/2.html#save{js}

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

<template #explanation="{ step }">

<div v-show="step === 1">

**Why is the list empty?** [`db.query`](/api/query) returns one object per saved note. An empty array tells the page to show **No notes yet**. If you’ve been here before, you’ll see your earlier notes.

::: details Where does the table come from?
Each version calls [`openDB`](/api/open-db) with the same name, then creates the table if needed. Each row gets an ID and starts with `done = 0`.

<<< ../public/steps/1.html#open{js}

<<< ../public/steps/1.html#schema{js}

If setup fails, the app closes the connection and rethrows the error. Otherwise it reuses the connection until `pagehide`.
:::

</div>

<div v-show="step === 2">

**Your note now has an ID.** The form trims the text and binds it to the `?`. [`db.exec`](/api/exec) returns write metadata. The helper reads the list again to get the new row.

<<< ../public/steps/2.html#refresh{js}

After a reload, `refresh()` has no write callback, so it only reads. On a fresh run, look for a row like `{ id: 1, body: "Pack the map", done: 0 }`. If a write fails, the helper skips the read. Reload to check what was saved before trying again.

</div>

<div v-show="step === 3">

**The checkmark comes back.** The handler binds `[1, row.id]` to check this row or `[0, row.id]` to clear it. It waits for the saved change before showing the new checkmark. Only this version turns the `done` column into a checkbox.

Go back to [Save a note](#step-2). In <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>, open **lesson-field-notes → Tables → notes**. The column still holds your choice.

</div>

</template>

</TutorialSteps>

## How does the note get back on screen?

All three versions open the same file. **Reload** reads the rows from that file. Only the controls on the page change when you switch steps.

![A tick changes one row in SQLite. A fresh query rebuilds the list and a reload reads the same file.](/diagrams/save-reload.svg)

For the same save and refresh in a component, see [React](/frameworks/react#exec) or [Vue](/frameworks/vue#exec).

## Run a step locally

**This step** highlights the code that changed. For the complete app, copy **index.html** and **field.css** for the step you want into one folder. Change the stylesheet path in the HTML to `./field.css`. Start the [local server with isolation headers](/tutorials/notes#set-up-a-local-copy).

Your local server has its own storage. Save a sample note there before switching HTML versions. Keep the same address and browser profile to see it again.

Ready to filter the list? [Explore the finished notebook](/tutorials/notes). It opens a separate file, `tutorial-notes`, so you’ll start by adding two reminders.
