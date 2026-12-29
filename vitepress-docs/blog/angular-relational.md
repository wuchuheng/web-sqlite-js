---
description: Use a SQLite transaction in Angular to save a notebook and its note together, then test rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in Angular

One click creates a notebook, adds its first note and updates the list in Angular. If the form shows an error, which step can you safely repeat?

Start with a successful save. Enter `Coast` in **Notebook** and `High tide` in **Note**. Pick another name if Coast is in use. Choose **Save** and look for `Coast · High tide`.

<LiveExample src="/demos/angular-books.html" name="Angular notebooks" />

## What happened before the error? {#prove-the-relationship-and-the-rollback}

Now enter an unused notebook name such as `Ghost` and clear **Note**. Choose **Save**. SQLite rejects the empty note with a `CHECK` error. The handler leaves the previous query result in the signal, so the screen still shows Coast.

Could there be an empty notebook in the database? The `LEFT JOIN` reads every notebook, even ones with no matching notes. An empty one would appear as **Ghost · (empty)**.

Choose **Read notes**. The handler [refreshes the query signal](/frameworks/angular#query) without running either insert. Once the error clears, check that Coast is present and Ghost is absent.

If the write had committed and only the read had failed, this same button would have revealed the saved note. Trying **Save** again could have inserted a duplicate.

## Which ID did the second write use? {#one-notebook-many-notes}

Return to `Coast` and save `Sea mist`. Now `list.rows()` supplies two Coast rows to `@for`. Both refer to one notebook. Follow its ID from the notebook to the two notes.

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

Open **article-books → Tables** in [Web SQLite DevTools](/devtools). Your actual ID may differ from 7. Check that `notes.notebook_id` matches Coast’s `id` in `notebooks` for both rows.

## Where the transaction ends {#save-the-pair}

Start with the [Angular form](/blog/angular-sqlite). Keep the CLI headers and the `Sql` service from `web-sqlite-js/angular`. Replace `src/app/store.ts` with this file. The provider will open `article-books`, separate from your original `article-notes`.

::: details src/app/store.ts

<<< ./examples/books.ts

:::

In `src/app/app.ts`, insert this field before the note input.

```html
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

Keep the query in the component’s field initializer. This time `select` returns a joined row like `{ body: "Coast · High tide" }`, so the template can keep reading `text.body`.

```ts
readonly list = this.sql.query<{ body: string }>(select);
```

In the [transaction callback](/frameworks/angular#transaction), the first `tx.exec` creates or reuses a notebook. The second binds the note body first and the name used to look up the notebook ID second.

<!--@include: ./examples/angular-pair.txt-->

When `this.sql.transaction` resolves, both writes have committed. An error inside the callback, like the one from the blank note, [rolls them back](/transactions#rollback). Keep `this.list.refresh()` **outside** that callback so a failed read can be retried by itself.

Save a pair in your local Angular app and reload. The initial query should return the joined row.
