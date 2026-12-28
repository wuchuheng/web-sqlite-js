---
description: Set up Web SQLite in Plain JavaScript via a CDN. Choose a browser entry point, share query results and decide when to close each connection.
---

# Plain JavaScript via a CDN

Save a field observation from a single HTML file. There is no package installation. The page imports one versioned ES module when you first press a button.

## Start with one form

[Quick Start for native DOM](/getting-started?setup=cdn#setup-http-headers) · [How to Use SQLite in Plain HTML via a CDN](/blog/cdn-sqlite)

Serve `index.html` over HTTPS or localhost with both isolation headers. The file includes its own styling and JavaScript. It needs a network path to jsDelivr.

Open `index.html`. The form's submit handler prevents navigation and copies the current fields to `FormData`. Read notes calls the same function with no argument. The list uses `textContent`, so an angle bracket in a note remains text.

![A browser event opens a local database, reads a list and closes the connection before updating the view](/diagrams/note-events.svg)

## Share the result

Share a function between DOM handlers instead of opening one database per list item. Resolve buttons once and render all rows from a single query. Use text nodes for user content.

The first example keeps the lifetime small. Each action opens `article-notes`, optionally inserts a bound value, selects the ordered rows and closes in `finally`. Keep one operation in flight for this database. When a shared connection makes sense, open it once in its owner and pass the actions to consumers.

| Event               | What changes                                                  |
| ------------------- | ------------------------------------------------------------- |
| Edit the draft      | Only the input changes.                                       |
| Save                | Insert one row, then replace the displayed list from a query. |
| Read notes          | Run a fresh query without submitting the form.                |
| Another view writes | The current list keeps its last result until you read again.  |

## Clean up and verify

These script-level handlers live as long as the document. A widget that is removed and reattached can use a single AbortController to unregister its listeners. Wait for ongoing SQL to settle before closing a shared handle.

Save a distinctive note, reload on the same origin and choose **Read notes**. Verify a single copy. If a refresh fails after a write, retry the read alone. See [persistent storage](/storage) for profile and retention limits.

## Continue

- [How to Use a Local Relational Database in Plain JavaScript via a CDN](/blog/cdn-relational)
- [Build the notes app](/tutorials/notes)
- For a bundled plain JavaScript project, choose [JavaScript + Vite](/getting-started?setup=vanilla).
