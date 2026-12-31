---
description: Find a missing SQLite connection, pick the right frame and check saved rows in the browser console.
next: false
---

# Troubleshoot the SQLite panel

The panel follows **open connections** in the tab you’re inspecting. A file can still be on disk even if the panel no longer lists it.

## Why is the database missing? {#why-is-the-database-missing}

Open **Chrome DevTools → SQLite** in the tab running your app.

- **The list is empty.** If you installed the extension while the app was open, reload the app tab. Check that the app opened the database successfully. Choose **Retry** if offered. If the list stays empty, check that the extension has access to the site.
- **The document is unavailable.** After a reload, select the app’s new connection in the sidebar.
- **Several connections have the same name.** For an embedded app, use the **Frame** number beside the name to [identify the right instance](/devtools/tables#examples).
- **I see `local-playback` and the rows keep changing.** The Playground is running the automatic demo. Choose **Try it live** on the page, then select `local-demo` in the panel.
- **Quick Start printed a row and then the database disappeared.** The [example](/getting-started#usage) calls `db.close()` in `finally`. The file stays in [browser storage](/storage). Try a [framework demo](/frameworks/) that keeps its connection open while mounted. In your own app, keep the connection open during inspection and await [`db.close()`](/api/close) when you’re done.

## Check the connection in the Console {#inspect-the-live-connection}

You can check [`window.sqlite`](/api#window-sqlite) without the extension. In **Console**, choose the execution context of the page or iframe that opened the database. Each frame has its own list of open connections. If another script owns `window.sqlite`, skip these checks.

Run `Object.keys(window.sqlite ?? {})` to list the names. For an embedded example, compare the list with the [example’s database name](/devtools/tables#examples).

To check saved rows in the <a href="/#practice" target="_blank" rel="noopener noreferrer">Playground ↗</a>, use the main page’s execution context. If the list shows `local-playback`, choose **Try it live** on the page and list the names again. When the list includes `local-demo`, run this query.

```js
const db = window.sqlite["local-demo"];
console.log(await db.devTool.getInfo());
console.table(
  await db.query(`
    SELECT id, username, email
    FROM users
    ORDER BY id
  `),
);
```

A fresh practice database reports `filename: "local-demo"` and `version: "0.0.0"`. Its [active file](/devtools/versions#find-the-active-file) is `local-demo/versions/0.0.0.sqlite3`. After reloading, get the connection again before querying it.

## Check panel settings {#panel-settings}

The header shows **Current migration**. Look in the footer for the library and SQLite engine versions. To find the extension version, open **Settings → About** with **Ctrl+/** or **⌘+/**. Use the sun or moon button to change themes. The panel remembers your choice.

**Open databases** shows each connection’s current version and active SQLite file size. The size excludes metadata and older copies. The creation time comes from the initial version in the local release history.
