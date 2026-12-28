---
description: Build three small SQLite browser apps. Keep notes through a reload, commit a batch of tasks together and compare two downloaded snapshots.
---

# Tutorials

Choose a project and open its working version before you start coding. Each runs in a separate local database and uses the same two hosting headers. Use sample data.

| Build                             | What to test                                                              |
| --------------------------------- | ------------------------------------------------------------------------- |
| [Field notes](/tutorials/notes)   | Save a note, mark it complete, reload the page and download the database. |
| [Today's tasks](/tutorials/todos) | Reject a whole batch when one title is a duplicate.                       |
| [Snapshot lab](/tutorials/backup) | Keep two versions of a draft and check which rows each file contains.     |

![Field notes after a reload with a completed lighthouse check and an open tide observation](/articles/notes.png)

The checkmark and the note text come from SQLite. If you're curious how to prove that, try the [reload experiment](/blog/sqlite-after-reload). For a framework project, pick [your UI library](/frameworks/) first.
