---
description: Reopen the Quick Start address book, share a SQLite connection across two reads and close it when the page is done.
---

# Open a database

Alice is already in your address book. When the app opens tomorrow, how will it find her? Call [`openDB`](/api/open-db) with the same database name and share the connection between the contact list and Alice’s card.

## Reopen the address book {#reopen}

[Quick Start](/getting-started#usage) saved Alice in `quick-start` and closed the connection. The file stays in the browser.

![Quick Start saved and read Alice before closing the connection. Opening the same file finds Alice again.](/diagrams/lifecycle.svg)

::: details Starting here? Save the sample contact once
[Set up Vite and its two headers](/getting-started#setup-http-headers). Run this in `src/main.js` and look for Alice in the console.

<!--@include: ./.vitepress/FirstQuery.md-->

:::

Replace `src/main.js` with this module and reload the page in the same browser profile at the same origin (protocol, host and port). The module reopens `quick-start` and uses **one connection** for both reads.

```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  const contacts = await db.query(`
    SELECT id, username
    FROM users ORDER BY id
  `);
  console.log(contacts);

  const card = await db.query(
    `SELECT email FROM users
     WHERE id = ?`,
    [1],
  );
  console.log(card);
} finally {
  await db.close();
}
```

The first query lists the contacts. The second looks up Alice’s email using the ID (`1`) that Quick Start assigned to her. With only the original Quick Start contact, the console shows these results.

```text
[{ id: 1, username: "Alice" }]
[{ email: "alice@example.com" }]
```

## Who should close the connection?

In this short script, `finally` closes the connection even if a read fails. In an app, let the owner of `db` close it when the last screen finishes using it.

If another screen needs the address book while it’s open, pass it the existing `db`. [Opening the same name twice in one window](/troubleshooting#duplicate-open) fails. If you need a new connection, await [`db.close()`](/api/close) before reopening.

Using a [framework](/frameworks/)? Let the provider own the connection. It closes the database when it unmounts.

Alice has a new work email. [Change her address using the ID you just read](/essentials#execute).
