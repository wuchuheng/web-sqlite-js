---
description: Learn how to open browser SQLite, read and write notes, commit tasks together and verify files using running examples and their source.
---

# Tutorials

[Build a notebook in three steps](/tutorials/steps). Save a reminder, check it off and reload the page. SQLite keeps both the text and the checkmark in this browser.

You can start here without installing anything. Each step pairs the running app with the few lines that make it work. Open **index.html** for the complete page.

![Field notes after a reload with a completed lighthouse check and an open tide observation](/articles/notes.png)

Already comfortable with [saving and reading a note](/tutorials/steps#how-does-the-note-get-back-on-screen)? [Open the finished notebook](/tutorials/notes) to filter your reminders and download a SQLite file. Will that file include a reminder the filter hides?

## Try another experiment

- [Save a checklist in one transaction](/tutorials/todos). See what happens to the first task when the last one fails.
- [Take two snapshots](/tutorials/backup). Save a revision in between and find out why two files of the same size can hold different rows.

Each HTML project opens its own database, so you can start fresh in each one. Use sample data.

## Using a framework?

[Try React hooks in practice](/tutorials/hooks). Follow one click through a write and two reads, then make the second insert fail.

To show a list in a component, try `useQuery` in [React](/frameworks/react#query), [Vue](/frameworks/vue#query), [SolidJS](/frameworks/solid#query) or [Svelte](/frameworks/svelte#query). In [Angular](/frameworks/angular#query), call the service’s `query` method.

For server-rendered pages, start with the browser connection in [Next.js](/frameworks/next#provider) or [Nuxt](/frameworks/nuxt#provider).
