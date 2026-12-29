---
description: Build a browser task list that saves several tasks in one SQLite transaction. Cause a duplicate title, verify rollback and finish a task by ID.
---

<script setup>
import TutorialSteps from "../.vitepress/theme/components/TutorialSteps.vue"

const steps = [
  { name: "Add a batch", text: "Enter “Pack, Find map” and choose Add batch. Look for two tasks. If either title is already in use, pick fresh ones." },
  { name: "Test rollback", text: "Enter “Buy tickets, Pack” and choose Add batch. The second title must repeat the first from step 1. When the error appears, choose Read tasks. Did Buy tickets survive?" },
  { name: "Finish a task", text: "Change the batch to “Buy tickets, Fill bottle”. Add it and look for both new tasks. Finish permanently deletes one row. Choose Finish beside your first test task, then Reload." },
]
</script>

# Build a task list with batch entry

You paste a trip checklist. Halfway through, SQLite finds a title you’ve already saved. How much of the new list made it into the database?

Try it with sample tasks. The list stays open across all three steps. **Finish** permanently deletes a task.

<TutorialSteps name="Today’s tasks" src="/labs/todos.html" :steps="steps">

<template #excerpt="{ step }">

<div v-show="step === 1">

<<< ../public/labs/todos.html#part-1{js}

</div>

<div v-show="step === 2">

<<< ../public/labs/todos.html#part-2{js}

</div>

<div v-show="step === 3">

<<< ../public/labs/todos.html#part-3{js}

</div>

</template>

<template #html>

<<< ../public/labs/todos.html

</template>

<template #css>

<<< ../public/labs/field.css

</template>

</TutorialSteps>

## Keep each batch together

In [Add a batch](#step-1), the form splits the text at commas and trims each title. With `Pack, Find map` in the input, `titles` holds `["Pack", "Find map"]`. Pass both through one [`db.transaction`](/api/transaction) callback.

<<< ../public/labs/todos.html#batch{js}

Each `tx.exec` binds one title to `?`. Use `tx` throughout the callback because calling the outer `db` can stall the transaction. Wait for each insert and let any error leave the callback. When both writes succeed, the transaction commits and the form reads the saved tasks.

## Break the second insert

In [Test rollback](#step-2), try `Buy tickets, Pack`. The first title is fresh. The second produces a `UNIQUE` error. Did `Buy tickets` get through?

The page’s `run` helper takes an optional write callback. Find the place where the error interrupts it.

<<< ../public/labs/todos.html#read{js}

The rejected write skips the query. The list is still showing the last successful read. Choose **Read tasks**. This calls `run()` without a write and [`db.query`](/api/query) returns a fresh array of `{ id, title }` rows. On a new database you should see the two original tasks.

![Today’s tasks after a fresh read with Pack and Find map but no Buy tickets](/articles/tasks.png)

Both inserts used the same transaction. The duplicate caused SQLite to undo the first insert too. That’s a [rollback](/transactions#rollback).

![Buy tickets is inserted first. Pack violates a uniqueness constraint and the entire batch rolls back](/diagrams/task-batch.svg)

A failed read after a successful commit can also leave old rows on screen. Retry **Read tasks** before adding anything else. You can check **tutorial-tasks → Tables → tasks** in [Web SQLite DevTools](/devtools).

## Finish a task

In [step 3](#step-3), replace the duplicate with `Fill bottle` and submit the corrected batch. On a fresh run there should be four tasks.

**Finish** permanently deletes one row. The handler takes the ID from the rendered task.

<<< ../public/labs/todos.html#remove{js}

[`db.exec`](/api/exec) binds that ID and returns a promise for metadata such as `changes`. The helper waits for it and reruns the list query. Choose **Finish** beside your test task `Pack` and reload. Three tasks should remain.

For a framework version of the same batch, follow [React’s transaction hook](/frameworks/react#transaction) or [Angular’s injected service](/frameworks/angular#transaction). Both refresh the screen after commit.

## Set up a local copy

<a href="/labs/todos.html" download="index.html">Download the complete index.html</a> or <a href="/labs/todos.html" target="_blank" rel="noopener">open Today's tasks in its own tab</a>.

<!--@include: ./_setup.txt-->

To start with an empty list, change `tutorial-tasks` in your copy to a new name. [Snapshot lab](/tutorials/backup) shows how to keep a copy of a database before you change it.
