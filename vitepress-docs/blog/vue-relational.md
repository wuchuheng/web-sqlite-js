---
description: Use a SQLite transaction in Vue 3 to save a notebook and its note together, then test rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in Vue 3

In the [first Vue form](/blog/vue-sqlite), one line of template code displayed `High tide`. The same line can show `Coast · High tide` with the notebook name pulled from a second table.

Enter `Coast` in **Notebook** and `High tide` in **Note**. Pick a fresh notebook name if Coast is already in the list. Choose **Save** once.

<LiveExample src="/demos/vue-books.html" name="Vue 3 notebooks" />

## One loop for two tables {#one-notebook-many-notes}

Here’s the entire loop from the first form.

```vue
<li v-for="(text, i) in list.rows" :key="i">{{ text.body }}</li>
```

The template still reads `text.body`. Look at the last two words on the first line of the new [query](/frameworks/vue#query).

```sql
SELECT b.name || ' · ' || COALESCE(n.body, '(empty)') AS body
FROM notebooks AS b LEFT JOIN notes AS n ON n.notebook_id = b.id
ORDER BY b.id, n.id
```

`AS body` gives the joined text the name the loop already reads. An item in `list.rows` can now be `{ body: "Coast · High tide" }`. SQLite has already put the two pieces together.

Leave the notebook name in place. Change **Note** to `Sea mist` and save. Look for Coast twice. Both notes reference the same notebook ID, shown here as 7.

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

In [Web SQLite DevTools](/devtools), open **article-books → Tables**. Find Coast once in `notebooks`, then match its ID to the `notebook_id` in both `notes` rows.

## Is the list up to date? {#prove-the-relationship-and-the-rollback}

Try a new notebook name like `Ghost`. Clear **Note** and choose **Save**. You should see a `CHECK` error. The write failed before `list.refresh()` ran, so `list.rows` still holds the previous result.

Suppose the notebook survived without a note. The query starts with every notebook. Its `LEFT JOIN` keeps the notebook even when no note matches, and `COALESCE` fills in the missing body. You would see **Ghost · (empty)**.

Choose **Read notes** to run the join again. Once the error clears, both Coast notes should remain and the list should contain no Ghost. If the read fails too, repeat that read before trying another insert.

## Change the form, keep the loop {#save-the-pair}

In the Vue project from the first article, keep the headers and `createSql` in `src/main.ts`. Replace `src/store.ts` with the notebook store. The plugin now opens `article-books`. Your original rows stay in `article-notes`.

::: details src/store.ts

<<< ./examples/books.ts

:::

In `src/App.vue`, add this input before the note field.

```html
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

Use [`useTransaction`](/frameworks/vue#transaction) from `web-sqlite-js/vue` during setup. The existing submit handler can pass both fields to the action.

<!--@include: ./examples/write-pair.txt-->

The first statement keeps an existing notebook or creates one. The second looks up its ID and inserts the note. When the blank note fails, letting the error leave the callback [rolls back both writes](/transactions#rollback).

Save a pair in your local app and reload. The old loop should show the new name and note together.
