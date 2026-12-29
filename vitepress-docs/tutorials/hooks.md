---
description: Learn four React hooks in a running SQLite task list. Follow one submit through a write, two refreshed reads and a transaction that fails halfway.
---

<script setup>
import TutorialSteps from "../.vitepress/theme/components/TutorialSteps.vue"

const steps = [
  { name: "Read", text: "Type a new title such as “Pack water”. Choose Refresh. Did it reach the list or Latest? Leave the draft in place for step 2." },
  { name: "Save", text: "Choose Add once. Find your title in the list and beside Latest. Choose Refresh again. How many rows did that click add?" },
  { name: "Roll back", text: "Enter a fresh title followed by a comma and your saved title, for example “Find map, Pack water”. Choose Add, then Refresh. Look for the first title." },
]
</script>

# React hooks in practice

One click on **Add** puts a task in two places, the list and the **Latest** label. Did the form save it twice? Follow a single title through the three steps below. Pick a new title if you’ve already tried the [React example](/frameworks/react).

<TutorialSteps name="React task list" src="/demos/react-todos.html" :steps="steps" :source-files="['App.tsx', 'todos.ts']">

<template #excerpt="{ step }">

<div v-show="step === 1">

```tsx
const list = useQuery<Todo>(all);
const latest = useFirst<Todo>(newest);
```

</div>

<div v-show="step === 2">

```tsx
const add = useExec<string>(insert);
```

```tsx
if (tasks.length === 1) await add(tasks[0]);
```

</div>

<div v-show="step === 3">

```tsx
await batch.transaction(async (tx) => {
  for (const task of tasks) await tx.exec(insert, [task]);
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

</TutorialSteps>

## Why did the draft stay in the field?

A hook lets a React component use a connection from a parent and follow the state of an operation. Look in **App.tsx**. `App` provides the connection and `Tasks` calls the hooks. To run the same app locally, [install the package and copy the two source files](/frameworks/react#start-with-one-form).

```tsx
<SqlProvider db="todos-react" releases={releases}>
  <Tasks />
</SqlProvider>
```

The provider opens the file and creates the table on the first visit using `releases` from **todos.ts**. `const db = useDb()` tells the form when opening finishes and whether it failed. The two queries run when `Tasks` mounts in the browser. Open **todos.ts** and compare the last few words in the SQL.

```ts
export const all = "SELECT id, title FROM todos ORDER BY id";
export const newest = "SELECT id, title FROM todos ORDER BY id DESC LIMIT 1";
```

`useQuery<Todo>(all)` gives the list an array in `list.rows`. `useFirst<Todo>(newest)` gives the label a single task in `latest.row`. Wait for `loading` to finish and check `error` before interpreting the result. On an empty table the answers are `[]` and `null`.

**Refresh** runs those reads again. Neither statement can see words still in the input field.

## How can one insert change two views?

In **todos.ts**, the insert has one placeholder. A single click supplies one title.

```ts
export const insert = "INSERT INTO todos(title) VALUES (?)";
```

In `Tasks`, `useExec<string>` turns that SQL into a function that accepts one string. Creating `add` leaves the table untouched.

```tsx
const add = useExec<string>(insert);
```

Only the submit handler calls `await add(tasks[0])`. Once SQLite accepts the title, the handler clears the field and reruns both reads.

```tsx
await Promise.all([list.refresh(), latest.refresh()]);
```

![A single committed write followed by one query for the list and one for the newest task.](/diagrams/framework-todos.svg)

A failed refresh can leave old rows on screen. If you already saved the title, try **Refresh** first. You can retry a read without repeating the write.

Want an **Edit** button? [See the three forms of `useExec`](/frameworks/react#exec). A tuple binds a title and ID together. A function can choose between an insert and an update at submit time.

## Where did the first title go?

The comma sends the form down a different path. At the top of `Tasks` you’ll find `const batch = useTransaction()`. In the submit handler, the callback runs one insert for each title using the same transaction.

```tsx
await batch.transaction(async (tx) => {
  for (const task of tasks) await tx.exec(insert, [task]);
});
```

The second title already exists. The `UNIQUE` constraint rejects it. The error escapes the callback, so SQLite rolls back the first insert too. The failed submit skipped the refresh. That’s why you needed **Refresh** to check what actually survived.

Now try two unused titles. Both should appear. Choose **Reload** to read them from the browser’s file again.

## Try the same form in your framework

Follow the read, write and transaction in [Vue 3](/frameworks/vue#query), [SolidJS](/frameworks/solid#query), [Svelte](/frameworks/svelte#query) or [Angular](/frameworks/angular#query). For a server-rendered page, start with the provider in [Next.js](/frameworks/next#provider) or [Nuxt](/frameworks/nuxt#provider).
