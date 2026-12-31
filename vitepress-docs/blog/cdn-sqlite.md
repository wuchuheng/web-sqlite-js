---
prev: { text: All articles, link: /blog/ }
next: { text: HTML + CDN guide, link: /frameworks/cdn }
description: Build a browser notes app in one HTML file. Load web-sqlite-js from a CDN, save observations by notebook and read them again after a reload.
---

# Build a Notes App in One HTML File with web-sqlite-js

This field notebook fits in one HTML file. A form collects your observations, SQLite saves them in the browser and a list shows each note beside its notebook name.

Enter `Coast` in **Notebook** and `High tide` in **Note**. Choose **Save** once. When **Coast · High tide** appears, choose **Reload** above the form. Your note should still be there.

<LiveExample src="/labs/cdn-books.html" name="HTML field notes">

::: code-group

<<< ../public/labs/cdn-books.html [index.html]

:::

</LiveExample>

## Run your own copy {#prepare-the-page}

<a href="/labs/cdn-books.html" download="index.html">Download index.html</a> into an empty folder. The file includes the styles and JavaScript. It needs access to jsDelivr to load the library.

SQLite needs shared memory. To send the two isolation headers with the page, save this file as `_headers` next to `index.html`.

```text
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
```

With Node.js installed, run this command in the same folder. You can also use the [Python server](/tutorials/notes#set-up-a-local-copy).

```bash
npx wrangler pages dev .
```

Open the localhost URL and check that `window.crossOriginIsolated` returns `true` in the browser console. If it’s `false`, [check the response headers](/deployment#verify). Your local copy has its own [browser storage](/storage#local-storage), so save `High tide` under `Coast` here too. Use a fresh name if needed.

## Open the notebook {#write-the-database-function}

Follow the `<script type="module">` at the end of **index.html**. The page calls `run()` on startup. Its first call to `notes()` opens the database with [`openDB`](/frameworks/cdn#provider).

```js
const { default: openDB } = await import(
  "https://cdn.jsdelivr.net/npm/web-sqlite-js@3.0.1/dist/index.js"
);
const db = await openDB("article-books");
```

`connect()` enables foreign keys and creates `notebooks` and `notes` if needed. Both buttons reuse this connection. The page closes it on `pagehide` and reopens it on return from the browser’s back/forward cache.

## Save a second observation {#follow-the-two-dom-events}

Keep `Coast` in **Notebook** and type `Sea mist` in **Note**. Choose **Read notes**. The button calls `run()` with no form data, so the list still shows the first observation.

Now choose **Save**. The submit handler calls `event.preventDefault()` to keep the page open. It passes `new FormData(form)` to `run`, which gives `notes(entry)` both values.

### Write the pair together {#save-the-pair}

The [transaction](/frameworks/cdn#transaction) creates a notebook only if its name is new. The second statement always looks up the ID by name and stores it with the note.

```js
await db.transaction(async (tx) => {
  await tx.exec(
    "INSERT INTO notebooks(name) VALUES (?) ON CONFLICT(name) DO NOTHING",
    [name],
  );
  await tx.exec(
    "INSERT INTO notes(notebook_id, body) SELECT id, ? FROM notebooks WHERE name = ?",
    [body, name],
  );
});
```

The second statement’s first `?` takes `Sea mist` and its second takes `Coast`. [Binding the values](/essentials#parameter-binding) also handles names containing apostrophes, such as `Sam's notebook`.

## Show both notes under Coast {#one-notebook-many-notes}

After the commit, [`db.query`](/frameworks/cdn#query) runs the same query that **Read notes** uses.

```sql
SELECT b.name, n.body
FROM notebooks AS b LEFT JOIN notes AS n ON n.notebook_id = b.id
ORDER BY b.id, n.id
```

Both notes share one notebook ID. The join supplies Coast’s name once for each note.

![High tide and Sea mist both refer to the Coast notebook through notebook_id 7.](/diagrams/notebook-join.svg)

`run` replaces the list with one `<li>` per result. It uses `textContent` so even angle brackets in a note appear as text.

## Reload without submitting {#save-once-read-twice}

Reload the same URL in the same browser profile. Startup calls `run()` without form data, so it reads both notes without inserting another copy.

![The HTML app lists Coast · High tide and Coast · Sea mist.](/articles/books-result.png)

To inspect your copy, open **article-books → Tables** in <a href="/devtools/tables.html#examples" target="_blank" rel="noopener">Web SQLite DevTools ↗</a>. Match Coast’s `id` in `notebooks` to `notebook_id` in both `notes` rows.

### Try a blank note {#prove-the-relationship-and-the-rollback}

Use a new notebook name like `Ghost`, clear **Note** and choose **Save**. This form lets the blank note reach SQLite. The `CHECK` constraint rejects it, and the transaction [rolls back](/transactions#rollback) the notebook insert too.

The error interrupted the handler before it updated the list. Choose **Read notes**. The `LEFT JOIN` keeps even empty notebooks, so a leftover notebook would show up as **Ghost · (empty)**. After the read succeeds, you should see both Coast notes and no Ghost. If a read fails after a commit, retry just the read to avoid saving a duplicate.
