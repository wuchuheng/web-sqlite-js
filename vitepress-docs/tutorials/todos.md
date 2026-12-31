---
description: Build a browser checklist. Add tasks together, keep a checkmark after a reload and undo a deletion. Try a rollback in a local copy.
---

<script setup>
import TutorialSteps from "../.vitepress/theme/components/TutorialSteps.vue"

const steps = [
  { name: "Add a batch", text: "Choose Batch add. Put “Pack, find map” on the first line and “Buy tickets” on the second. Choose Add tasks. How many new rows do you see?" },
  { name: "Check it off", text: "Choose Edit beside “Buy tickets”. Change it to “Buy train tickets” and press Enter. Check it off, choose Reload, then open Completed. What survived?" },
  { name: "Undo a deletion", text: "Choose Delete beside “Buy train tickets”. Choose Undo before reloading. Now reload and look under Completed. Is the restored task still checked?" },
]
</script>

# Build a checklist that remembers what you’ve done

You’re planning a trip. Build a checklist that remembers what’s left to do and what you’ve already finished, even after you reload the page.

Try the three steps below with sample tasks. This list shares its file with the [plain JavaScript](/frameworks/vanilla) and [HTML + CDN](/frameworks/cdn#todos) examples. If you’ve already tried them, use the newest rows at the bottom of the list.

<TutorialSteps name="My tasks" src="/labs/todos.html" :steps="steps" :source-files="['index.html', 'todos.css']">

<template #excerpt="{ step }">

<div v-show="step === 1">

<<< ../public/labs/todos.html#batch{js}

</div>

<div v-show="step === 2">

<<< ../public/labs/todos.html#toggle{js}

</div>

<div v-show="step === 3">

<<< ../public/labs/todos.html#undo{js}

</div>

</template>

<template #html>

<<< ../public/labs/todos.html

</template>

<template #css>

<<< ../public/labs/todos.css

</template>

<template #explanation="{ step }">

<div v-show="step === 1">

**Two lines became two tasks.** The comma stayed in the first title. The form trims each line and skips blanks. For everyday entries, type one title into the main field and press Enter.

A single [transaction](/api/transaction) saves the batch. Each `tx.exec` binds one title to `?`. If a write fails, let the error leave the callback so SQLite rolls back the whole batch. The form keeps the text for another try.

</div>

<div v-show="step === 2">

**Both the new title and the checkmark survived.** After choosing **Edit**, press Enter or choose **Save** to save the new title. Press Escape to cancel the edit.

Checking a task sets its `done` field to `1`. Unchecking it moves it back to **Active**. Leave “Buy train tickets” checked for the next step.

Each update increases `revision`. If someone changes the same task in another tab, the old ID and revision no longer match a row. The update changes nothing and the app shows the latest list.

Want to see the stored value? In <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>, open **tutorial-tasks → Tables → tasks** and look for “Buy train tickets”. If the title appears more than once, use the row with the highest `id`.

</div>

<div v-show="step === 3">

**The task returned with its checkmark.** The app kept a copy of the deleted row in memory. **Undo** inserts it again with the same ID, title and completion flag and a higher revision.

**Clear completed** removes all completed tasks, including those hidden by the current filter. **Undo** restores the whole group. Only the most recent deletion can be undone, and reloading clears the in-memory copy.

::: details How does the app know what to restore?
`group` holds one task for **Delete** or all the checked tasks for **Clear completed**. The app remembers those rows only after the transaction commits.

<<< ../public/labs/todos.html#remove{js}

If any revision is out of date, `check` throws. The transaction rolls back the entire deletion and the previous undo stays available.
:::

</div>

</template>

</TutorialSteps>

## Check what actually committed

When a write succeeds but the list fails to load, the app says “Saved. Retry to load the updated list.” Choose **Retry** to read the list again without adding the saved tasks twice.

For the same batch in a component, follow [React’s transaction hook](/frameworks/react#transaction) or [Angular’s service](/frameworks/angular#transaction).

## Set up a local copy

Save <a href="/labs/todos.html" download="index.html">index.html</a> and <a href="/labs/todos.css" download="todos.css">todos.css</a> in an empty folder. Follow the [plain HTML server setup](/deployment#static-html) to send both isolation headers. The browser needs access to jsDelivr to load Web SQLite.

Your local copy has its own [browser storage](/storage). To try the hosted version on its own, <a href="/labs/todos.html" target="_blank" rel="noopener">open My tasks in a new tab</a>.

## What if the batch stops halfway? {#rollback}

**Undo** restores tasks after a deletion commits. A rollback cancels an unfinished transaction.

In this local test, “Buy tickets” comes first. Its insert succeeds, but the callback throws an error before the second insert runs. SQLite rolls back the first insert, so neither task is added.

![Buy tickets is inserted, the callback throws before the second insert and the transaction rolls back.](/diagrams/task-batch.svg)

::: details Try a rollback in your local copy
In your local `index.html`, temporarily replace the `for` loop inside the batch form’s transaction with these lines.

```js
await tx.exec("INSERT INTO tasks(title) VALUES (?)", [titles[0]]);
throw new Error("Cancel the batch");
```

Save the file and reload. Choose **Batch add** and type two fresh titles on separate lines, starting with `Buy tickets`. Choose **Add tasks**. The form reports that it couldn’t save. Reload and search the list for both titles. Neither should appear.

Restore the original loop, save the file and reload the page. Use **Batch add** to submit the same two titles again. Both should now appear together.
:::

[Snapshot lab](/tutorials/backup) shows how to keep a copy of a database before you change it.
