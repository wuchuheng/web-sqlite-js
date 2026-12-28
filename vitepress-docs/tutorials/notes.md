---
description: Build a local notes app in plain HTML with Web SQLite. Complete and filter notes, reload the page and export every row to a SQLite file.
---

# Build a notes app that remembers a checkmark

<a href="/labs/notes.html" target="_blank" rel="noopener">Open Field notes in a new tab</a> and type a reminder you can recognize. Use sample data. This demo writes to the current browser profile.

![Field notes shows one completed lighthouse check and an unchecked reminder to record the tide](/articles/notes.png)

The text tells you which row was saved. The checkmark tells you whether a second, independent change survived.

## Set up a local copy

<!--@include: ./_setup.txt-->

## Build the form and its database

Save <a href="/labs/notes.html" download="index.html">the complete index.html</a> or copy the source below. The form starts with Save disabled. It becomes available once the first read finishes.

<details>
<summary>View index.html</summary>

<<< ../public/labs/notes.html

</details>

1. Start with the `notes` table in `refresh`. Each row gets an integer key and a `done` flag that defaults to zero. The table is created only if missing. An empty list is a valid first result.
2. In `form.onsubmit`, take a copy of the text before awaiting anything. `db.exec` binds the value to `?`. Try a name with an apostrophe to see why [parameter binding](/essentials#parameter-binding) matters.
3. In `renderNote`, use the row ID to toggle just one note, even if two titles match. The checkbox temporarily returns to its saved state. After the update, the query rebuilds the list from the database.
4. In `refresh`, bind the filter twice. `'all'` lets every row through. Otherwise `done = ?` selects just the matching rows. Rendering uses text nodes so user input stays text.

![Save or tick commits a change, SELECT repaints the list and a reload reopens the same file](/diagrams/save-reload.svg)

Only a submit or checkbox event changes a note. The initial `refresh()` has no write callback, so reloading cannot recreate your reminder.

## Check the result

1. Save `Check the lighthouse lens` with your own unique suffix. Save `Record the tide at noon` as a second note.
2. Tick your first note and wait for the list to return. Reload the same URL. You should see your unique note once, still checked.
3. Choose **Open**, then **Completed**. The first filter shows only the tide reminder. The second shows your checked note.
4. Leave **Completed** selected and click **Download**. Confirm that your browser saved a `.sqlite3` file. The filter affects the list only. Both notes should be in the file. [Check the file independently](/blog/sqlite-after-reload#verify-the-file).

## Try a failed save

Enter spaces and click **Save**. The form asks for text and preserves the list. If a later database operation fails, reload to check the saved rows before submitting again. A write can succeed even when the following read fails.

For a clean run, change `tutorial-notes` in your copy to a fresh database name and reload. Keep the old name so you can return to that file. To make several changes together, continue with [Today's tasks](/tutorials/todos).
