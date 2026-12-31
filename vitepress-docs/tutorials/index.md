---
description: Learn how to open browser SQLite, read and write notes, commit tasks together and verify files using running examples and their source.
---

# Tutorials

[Build a notebook in three steps](/tutorials/steps). Save a reminder, check it off and reload the page. SQLite keeps both the text and the checkmark in this browser.

You can start here without installing anything. Each step pairs the running app with the few lines that make it work. Open **index.html** for the complete page.

Already comfortable with [saving and reading a note](/tutorials/steps#how-does-the-note-get-back-on-screen)? [Open the finished notebook](/tutorials/notes) to filter your reminders and download a SQLite file. Will that file include a reminder the filter hides?

![Field notes after a reload with a completed lighthouse check and an open tide observation](/articles/notes.png)

## Try another experiment

Use sample data for both experiments.

- [Build a checklist](/tutorials/todos). Add several tasks in one transaction, then check one off and find it after a reload.
  The checklist shares its file with the [plain JavaScript](/frameworks/vanilla) and [HTML + CDN](/frameworks/cdn#todos) examples.
- [Take two snapshots](/tutorials/backup). Save a revision in between and find out why two files of the same size can hold different rows.

## Using a framework?

[Try React hooks in practice](/tutorials/hooks). See why one checkmark changes both the task list and the number of tasks left, then try deleting a task and undoing the change.

To show a list in a component, try `useQuery` in [React](/frameworks/react#query), [Vue](/frameworks/vue#query), [SolidJS](/frameworks/solid#query) or [Svelte](/frameworks/svelte#query). In [Angular](/frameworks/angular#query), call the service’s `query` method.

For server-rendered pages, start with the browser connection in [Next.js](/frameworks/next#provider) or [Nuxt](/frameworks/nuxt#provider).
