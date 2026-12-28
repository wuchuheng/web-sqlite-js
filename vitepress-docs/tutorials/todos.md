---
description: Build a browser task list that saves several tasks in one SQLite transaction. Cause a duplicate title, verify rollback and finish a task by ID.
---

# Build a task list with batch entry

Suppose you paste a trip checklist twice. How do you avoid saving half of it before the first duplicate stops the import?

<a href="/labs/todos.html" target="_blank" rel="noopener">Open Today's tasks</a> and add `Pack, Find map` in a fresh tab with no existing task data.

![Today's tasks with separate Finish buttons for Pack and Find map](/articles/tasks.png)

Each row has its own ID. **Finish** permanently removes that task from the practice list. Use disposable titles here.

## Set up a local copy

<!--@include: ./_setup.txt-->

## Keep each batch together

Save <a href="/labs/todos.html" download="index.html">the finished index.html</a> or copy this file.

<details>
<summary>View index.html</summary>

<<< ../public/labs/todos.html

</details>

1. In the table definition, mark `title` unique. The form uses commas as separators and trims each title. A trailing comma produces an empty title, which also fails the table constraint.
2. Inside `db.transaction`, pass each title as a [bound value](/essentials#parameter-binding) to `tx.exec`. Await every insert. Let an error leave the callback so the transaction rolls back.
3. The outer `run` helper reads only after the transaction finishes. **Read tasks** calls it without a write. After an error this gives an independent check of the stored rows.
4. **Finish** uses `DELETE FROM tasks WHERE id = ?`. Keep that separate from the batch insert so completing a task never repeats a previous import.

![Buy tickets is inserted first. Pack violates a uniqueness constraint and the entire batch rolls back](/diagrams/task-batch.svg)

A successful first statement is provisional until the transaction commits.

## Break the second insert

1. With `Pack` and `Find map` already saved, add `Buy tickets, Pack`. Expect a `UNIQUE` error.
2. Choose **Read tasks**. Only the original two tasks remain. If `Buy tickets` appears, check that both inserts used the same [transaction](/transactions#rollback) and that the callback allowed the exception to escape.
3. Change the batch to `Buy tickets, Fill bottle` and add it. All four tasks should appear. Choose **Finish** beside `Pack` and reload. Three remain.

To repeat safely, change `tutorial-tasks` in your copy to a new name. Use [Snapshot lab](/tutorials/backup) to see how a file captures a particular committed state.
