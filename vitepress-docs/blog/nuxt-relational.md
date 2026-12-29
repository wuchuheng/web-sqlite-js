---
description: Use a SQLite transaction in Nuxt to save a notebook and its note together, then test rollback with a LEFT JOIN.
---

# How to Use a Local Relational Database in Nuxt

You leave the notes page and come back. The Vue component has to rebuild the list. Does the Nuxt plugin have to open a new connection too?

Give the page two notes to remember. In the Vue form, enter `Coast` in **Notebook** and `High tide` in **Note**. Use a fresh name if Coast already exists. Save once, then change only the note to `Sea mist` and save again.

<LiveExample src="/demos/vue-books.html" name="Nuxt notebooks" />

## One name beside two notes {#one-notebook-many-notes}

You should see `Coast · High tide` and `Coast · Sea mist`. Open **article-books → Tables** in [Web SQLite DevTools](/devtools). Find the `id` of Coast in `notebooks`. It should appear beside both notes as `notebook_id`.

The diagram uses ID 7. The query gets the notebook name from that one row and returns it twice, once for each match.

![Notebook 7 named Coast links to two notes through notebook_id 7](/diagrams/notebook-join.svg)

The form shows the joined rows. To follow the connection through a route change, put that form on a Nuxt page.

## Change the file the plugin opens {#save-the-pair}

Start with the [Nuxt form](/blog/nuxt-sqlite), including its headers and navigation links. Keep `app/plugins/sql.ts`. It already imports the database name and schema from `app/features/notes/store.ts`.

Replace that store with this one. The plugin will open `article-books` on your local site. Rows in the original `article-notes` file stay there.

::: details app/features/notes/store.ts

<<< ./examples/books.ts

:::

In `app/features/notes/FieldNotes.vue`, add this field before the note input.

```html
<input name="book" aria-label="Notebook" placeholder="Notebook" />
```

During setup, call [`useTransaction`](/frameworks/nuxt#transaction) from `web-sqlite-js/vue` alongside the query. They share the connection provided by `createSql`.

<!--@include: ./examples/write-pair.txt-->

Restart the local app so the plugin picks up the new store. In `/notes`, save a new pair and wait for its joined row. Choose [Home and then Notes](/blog/nuxt-sqlite#leave-the-page-and-return) using `NuxtLink`.

The Nuxt app stays mounted. Its plugin keeps the connection while the page goes away. When `FieldNotes.vue` mounts again, its setup runs this line again.

```ts
const list = useQuery<{ body: string }>(select);
```

That [fresh query](/frameworks/nuxt#query) runs the join. Each result already contains the notebook name in `body`, so the loop over `list.rows` can display it unchanged. A full page reload creates a new app and reopens the same file.

## What if the first note is blank? {#prove-the-relationship-and-the-rollback}

Try an unused notebook name such as `Ghost`, clear **Note** and choose **Save**. SQLite accepts the name and rejects the blank body with a `CHECK` error. The handler skips the refresh. You’re still looking at the previous result.

The query starts with every notebook. Its `LEFT JOIN` includes notebooks with no notes, so a partial save would show **Ghost · (empty)**. Choose **Read notes** and wait for the error to clear. Look for your earlier pair and check that Ghost is absent.

The error left the callback, so SQLite [rolled back the first write](/transactions#rollback). If a save succeeds but the refresh fails, use **Read notes** again. That way you’ll see the committed note without writing it twice.
