---
description: Join notebooks and notes in Plain JavaScript via a CDN. Commit two related writes together and detect a failed rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in Plain JavaScript via a CDN

One HTML form can save a notebook and its first note in separate SQLite tables. What happens to the notebook if the note fails?

Enter a fresh name such as `Ghost` in **Notebook**, leave **Note** empty and choose **Save**.

<LiveExample src="/labs/cdn-books.html" name="HTML notebooks" />

You should see a SQLite `CHECK` error. The **Note** input has no `required` attribute, so the browser lets the blank note reach SQLite. By then the first insert has already run.

## Could the first insert have survived? {#prove-the-relationship-and-the-rollback}

The error stopped the handler before `replaceChildren` could draw a new list. The old list tells you nothing about Ghost.

Suppose Ghost exists with no notes. A query starting from the notes would miss it. The page passes this SQL to [`db.query`](/frameworks/cdn#query). It starts with every notebook and keeps it even if nothing matches on the right.

```sql
SELECT b.name, n.body
FROM notebooks AS b LEFT JOIN notes AS n ON n.notebook_id = b.id
ORDER BY b.id, n.id
```

For a missing note, the page displays `(empty)`. A partial save would leave **Ghost · (empty)**. Choose **Read notes** now. Wait for the error to clear and check the fresh list. Ghost should be absent. If the read fails too, retry the read before writing again.

## Give the notebook two notes {#one-notebook-many-notes}

Use a fresh name like `Coast`. Save it with `High tide`, then change just the note to `Sea mist` and save again. Choose **Reload**. On a fresh run you’ll see two rows.

![The standalone HTML form lists Coast · High tide and Coast · Sea mist](/articles/books-result.png)

Find the ID shared by those two notes. The diagram uses 7. Your browser may choose a different number.

![Two notes point to the same Coast notebook through notebook_id 7](/diagrams/notebook-join.svg)

In [Web SQLite DevTools](/devtools), open **article-books → Tables**. Look up Coast’s `id` in `notebooks`, then find it beside both notes in `notes.notebook_id`.

## Keep the two writes together {#save-the-pair}

The submit handler reads `name` and `body` from one `FormData` object. The two [writes in the transaction](/frameworks/cdn#transaction) use the connection passed to the callback.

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

In the second statement, follow the placeholders from left to right. The first takes the note text. The second takes the name used to find its notebook ID. For Ghost the first value is empty, so the note fails its check. The error leaves the callback and SQLite [rolls back](/transactions#rollback) the new notebook too.

This version opens `article-books`, a separate file from the [single-note example](/blog/cdn-sqlite). It enables foreign keys on each connection so a note must point to an existing notebook.

Use <a href="/labs/cdn-books.html" target="_blank" rel="noopener">the standalone notebooks page</a> or <a href="/labs/cdn-books.html" download="index.html">download its index.html</a> and serve it with the [same two headers](/getting-started?setup=cdn#setup-http-headers). It imports the pinned browser module directly from jsDelivr.

<details>
<summary>View the complete index.html with both tables</summary>

<<< ../public/labs/cdn-books.html

</details>

Once the transaction commits, the page runs the join. If that last read fails, **Read notes** retries it safely. Another **Save** could append a second copy.
