---
description: Find an embedded example’s SQLite connection, filter its rows and check what the app saved.
prev:
  text: Install and inspect
  link: /devtools
---

# Tables and frames

In the <a href="/frameworks/react.html#todos" target="_blank" rel="noopener noreferrer">React example ↗</a>, enter `Pack water` or another title you haven’t used and press **Enter**. Keep the example open.

In that tab, open Chrome DevTools and choose **SQLite → todos-react → Tables → todos**. If you can’t find the panel or the connection, see [Find a running example](#examples).

## Find one row in a busy table

Enter the title you used in **Filter rows** and press **Enter**. Note the task’s ID and current `revision` so you can check the same row after an edit. Two tasks can have the same title.

![The todos table under todos-react · Frame 4 shows the task Pack water.](/articles/devtools-todos.png)

Click a column heading to sort. Click a cell to copy its value or choose **Copy row as JSON** beside the first cell to copy the entire row.

To browse more rows, clear the filter and use the controls at the bottom of the grid. The panel starts with 50 rows per page. Open **Schema** to inspect the columns or **DDL** to see the SQL that defines the table.

## Check a saved change {#review-a-change}

If you’re following the React example, check the task you added.

In the SQLite panel, choose **Refresh rows** at the bottom left of the table and find the same ID. Compare the saved values with your change.

For the React task in **Tables → todos**, `done` changes from `0` to `1` and `revision` increases by one. Uncheck the task and refresh again. The same row should now show `done` as `0`.

If the row is missing, clear any filters and check the selected frame. If you’re unsure whether the app added the task, [inspect the statement in Log](/devtools/query#inspect-the-query-and-its-log) before submitting the form again. Repeating a successful insert can create a duplicate task.

## Find a running example {#examples}

Switch back to the tab running your example and open **Chrome DevTools → SQLite** there. If the panel is missing, [install the extension](/devtools) and reload the example.

The panel lists open connections from the page and its accessible frames. Select the database for your example, then open **Tables** and choose the table listed below. For example, the [HTML + CDN guide](/frameworks/cdn) contains two apps. Choose `article-notes` for notes or `tutorial-tasks` for the checklist.

When two connections have the same name, compare the **Frame** numbers beside their names. The screenshot shows `todos-react · Frame 4`. Your frame number may differ. Selecting a connection targets that instance. Frames on the same origin can share a file, so an edit in one may appear in both.

| Example                                                                        | Database             | Table                |
| ------------------------------------------------------------------------------ | -------------------- | -------------------- |
| [React](/frameworks/react) or [Next.js](/frameworks/next)                      | `todos-react`        | `todos`              |
| [Vue](/frameworks/vue) or [Nuxt](/frameworks/nuxt)                             | `todos-vue`          | `todos`              |
| [Angular](/frameworks/angular)                                                 | `todos-angular`      | `todos`              |
| [Svelte](/frameworks/svelte)                                                   | `todos-svelte`       | `todos`              |
| [SolidJS](/frameworks/solid)                                                   | `todos-solid`        | `todos`              |
| [HTML + CDN notes](/frameworks/cdn#start-with-one-form)                        | `article-notes`      | `notes`              |
| [Blog notes app](/blog/#notes-app) in any framework                            | `article-books`      | `notebooks`, `notes` |
| [Field notes in three steps](/tutorials/steps)                                 | `lesson-field-notes` | `notes`              |
| [Finished notebook](/tutorials/notes)                                          | `tutorial-notes`     | `notes`              |
| [Snapshot lab](/tutorials/backup)                                              | `tutorial-backup`    | `revisions`          |
| [Task tutorial](/tutorials/todos) or [Vanilla JavaScript](/frameworks/vanilla) | `tutorial-tasks`     | `tasks`              |

If you reload an example, select its new connection. In the Chrome Console, choose the demo frame from the execution context menu before inspecting [`window.sqlite`](/api#window-sqlite).
