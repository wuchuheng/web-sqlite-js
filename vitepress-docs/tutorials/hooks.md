---
description: Build a local React task list with SQLite. Add a task, edit and complete it, save several more and undo a deletion.
---

<script setup>
import TutorialSteps from "../.vitepress/theme/components/TutorialSteps.vue"

const steps = [
  { name: "Add", text: "Note the remaining count beside My tasks. Type “Pack water, today” and press Enter. How much did the count change?" },
  { name: "Edit & check", text: "Choose Edit beside the “Pack water, today” task you added in step 1. Change it to “Pack water, two bottles” and choose Save. Check the task, choose Reload, then select Completed." },
  { name: "Batch & undo", text: "Select All. Choose Batch add, put “Map” and “Camera” on separate lines and choose Add tasks. Delete the “Camera” you just added, then choose Undo." },
]
</script>

# React hooks in practice

You’re packing for a trip. Your list should remember what you packed, even if you close the page halfway through. Let’s follow one task from the input to SQLite and back.

The [React](/frameworks/react) and [Next.js](/frameworks/next) examples share this list. Use sample tasks and change only the ones you add here.

<TutorialSteps name="React task list" src="/demos/react-todos.html" :steps="steps" :source-files="['App.tsx', 'todos.ts']">

<template #excerpt="{ step }">

<div v-show="step === 1">

```tsx
const list = useQuery<Todo>(all);
const remaining = useFirst<{ count: number }>(count);
const add = useExec<string>(insert);
```

</div>

<div v-show="step === 2">

```tsx
const rename = useExec<[string, number, number]>(renameSQL);
const change = useExec((task: Todo, action: "toggle" | "delete") =>
  changeSQL(task, action),
);
```

</div>

<div v-show="step === 3">

```tsx
const batch = useTransaction();
```

```ts
await batch.transaction(async (tx) => {
  for (const line of lines) await tx.exec(insert, [line]);
});
```

</div>

</template>

<template #html>

<<< ../frameworks/examples/React.tsx

</template>

<template #css>

<<< ../frameworks/examples/todos.ts

</template>

<template #explanation="{ step }">

<div v-show="step === 1">

**The remaining count goes up by one.** The comma is part of a single title. In **App.tsx**, `useExec<string>(insert)` prepares the write. The submit handler in **todos.ts** calls `await add(text)` with the whole string.

The write commits before the app asks two questions. Which tasks are on the list? How many still need packing?

```tsx
await Promise.all([list.refresh(), remaining.refresh()]);
```

`useQuery` gives React the rows. `useFirst` reads one row containing the count of tasks where `done = 0`.

If a read fails after a successful save, choose **Retry**. It repeats both reads without repeating the insert. Submitting the same title again would add a second task.

::: details Where does the connection come from?
In **App.tsx**, [`SqlProvider`](/frameworks/react#provider) opens `todos-react` and applies the schema from **todos.ts**. Inside `Tasks`, `useDb()` reports whether opening succeeded. The form tracks a pending save separately.
:::

</div>

<div v-show="step === 2">

**“Pack water, two bottles” is still checked under Completed.** Renaming the task kept its ID. In **todos.ts**, the three placeholders in `renameSQL` take the new title, the task’s ID and its revision when you chose **Edit**.

Renaming a task and toggling its checkbox each increase the revision by one. If another tab changes the task while you’re editing it, the revision no longer matches. Your save leaves the newer row untouched, and the app refreshes the list for you to review.

When you check the task, `changeSQL` sets `done` to `1`. After the change commits, the app refreshes the list and the remaining count drops by one.

![A checkbox changes one row. The list and remaining count refresh after the write commits.](/diagrams/framework-todos.svg)

To inspect the saved row, open Chrome DevTools in the tutorial tab and choose **SQLite → todos-react → Tables → todos**. If you can’t find the connection, see <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Find a running example in Web SQLite DevTools ↗</a>.

In the task list, uncheck your task. It disappears from **Completed**. Select **Active** to find it again.

</div>

<div v-show="step === 3">

**Camera is back.** You can undo only the most recent **Delete** or **Clear completed**. Reloading clears the undo history.

In **App.tsx**, `useTransaction()` supplies the `batch.transaction` function that the app passes to `taskActions` in **todos.ts**. The batch form skips blank lines and inserts one task per remaining line in a single transaction.

If the insert for Camera fails, the transaction helper rolls back the insert for Map too. Neither new task is saved.

In this example, both inserts succeeded and you deleted Camera separately. **Undo** starts a new transaction to restore the deleted tasks, including their checkmarks. Choose **Reload** to verify that both Map and Camera are still on the list.

</div>

</template>

</TutorialSteps>

## Build on this example

[Run the two source files in your React app](/frameworks/react#start-with-one-form). See [three ways to bind a write](/frameworks/react#exec) or [try a rollback in a local copy](/frameworks/react#clean-up-and-verify).

## Try the same form in your framework

Follow the read, write and transaction in [Vue 3](/frameworks/vue#query), [SolidJS](/frameworks/solid#query), [Svelte](/frameworks/svelte#query) or [Angular](/frameworks/angular#query). For a server-rendered page, start with the provider in [Next.js](/frameworks/next#provider) or [Nuxt](/frameworks/nuxt#provider).
