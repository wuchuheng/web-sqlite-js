---
description: Download the Quick Start address book as a SQLite file and check that Alice’s email made it into the backup.
---

# Database backup

You’re about to change computers. Alice’s email is still on this one. Before clearing any site data, save the address book and check that you can read it elsewhere.

## Download the address book {#download}

Open the app at the same URL and in the same browser profile you used for the [Quick Start database](/getting-started#usage).

::: details Starting here? Save the sample contact once
[Set up Vite and its two headers](/getting-started#setup-http-headers). Run this in `src/main.js` and look for Alice in the console.

<!--@include: ./.vitepress/FirstQuery.md-->

:::

**Keep the file private.** A snapshot includes every table in the active main database. Even deleted data can remain in unused pages. The migration catalog, previous database versions and attached databases stay separate.

Wait for [transactions](/transactions) to finish so the backup includes all committed changes. Replace `src/main.js` with this module and click **Download contacts** once.

```js
import openDB from "web-sqlite-js";

const button = document.createElement("button");
button.textContent = "Download contacts";
document.body.append(button);

button.onclick = async () => {
  button.disabled = true;
  try {
    const db = await openDB("quick-start");
    try {
      await db.download();
    } finally {
      await db.close();
    }
  } finally {
    button.disabled = false;
  }
};
```

[`db.download()`](/api/download) resolves when the browser receives the request. Check your downloads for `quick-start-0.0.0.sqlite3`. The browser can block or rename a download.

## Check the saved file

Open the downloaded file in a desktop SQLite reader. Run these checks on that file.

```sql
PRAGMA integrity_check;
SELECT username, email
FROM users WHERE id = 1;
```

Expect `ok` from the integrity check and a row with `Alice` and `alice@example.com` from the query. If you tried the [draft edits](/essentials#execute), they changed only a temporary copy. Keep the original site data until you’ve verified both results.

## Take a snapshot in code {#snapshot}

[`db.export()`](/api/export) returns the same committed snapshot as a `File` without starting a download. To check its SQLite signature, run this module in place of the button example.

```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  const file = await db.export();
  const header = await file.slice(0, 15).text();
  console.log(file.name, header);
} finally {
  await db.close();
}
```

Look for `quick-start-0.0.0.sqlite3` and `SQLite format 3`. If the first snapshot contains contact A and you then save contact B, the first snapshot still contains only A. Take another snapshot to include both A and B.

[Compare two snapshots](/tutorials/backup) or [add a phone column to the address book](/releases).
