---
description: Save a note in Plain JavaScript via a CDN, display the bound SQLite query result and read the same row after a browser reload.
---

# How to Use SQLite in Plain HTML via a CDN

This notebook is one HTML file. It loads Web SQLite from a CDN and keeps your notes in this browser. Try it before downloading anything.

Type a phrase you’ll recognize and choose **Read notes** first.

<LiveExample src="/labs/cdn-notes.html" name="HTML field notes" />

Your draft is still in the field. Now choose **Save** once. When you see the new row, choose **Read notes** twice. You should still have just one copy.

## Which button carried the text? {#follow-the-two-dom-events}

The submit handler prevents navigation and calls `run(new FormData(form))`. The other button calls `run()`. Both reach the same function, where the presence of form data decides whether to write.

```js
if (entry) {
  await db.exec("INSERT INTO notes(body) VALUES (?)", [
    String(entry.get("body") ?? ""),
  ]);
}

const rows = await db.query("SELECT body FROM notes ORDER BY id");
return rows.map((row) => row.body);
```

If you saved just `High tide`, [`db.query`](/frameworks/cdn#query) resolves to `[{ body: "High tide" }]`. The last line takes the text from each row. An empty table gives you `[]`, so the list stays empty.

Trace the two paths to that same query.

![Save inserts High tide and selects the rows. Read notes only selects the rows.](/diagrams/note-events.svg)

What if the text includes an apostrophe, as in `Sam's notebook`? [`db.exec`](/frameworks/cdn#exec) binds the first item in the array to the `?`. The apostrophe stays part of the [bound value](/essentials#parameter-binding). The list writes each value to `textContent`, which keeps even angle brackets as text.

## What survives a reload? {#save-once-read-twice}

Choose **Reload** above the form. The input starts empty. Look just below it for your saved words. Here’s a run with a single note.

![Field notes after a read shows High tide once under the empty input](/articles/notes-result.png)

On startup, the page calls `run()` with no form data. That’s why reopening the page can bring your note back without inserting it again.

If a save reports an error, use **Read notes** before trying another write. A commit can succeed even when the next query fails.

## Take the HTML with you {#prepare-the-page}

<a href="/labs/cdn-notes.html" target="_blank" rel="noopener">Open the working page</a> or <a href="/labs/cdn-notes.html" download="index.html">download index.html</a>. The file includes its own styles and loads the library from jsDelivr. You can skip npm and the build step.

Serve the file over HTTPS or localhost. Use the [Python server](/tutorials/notes#set-up-a-local-copy) or [configure your own server](/getting-started?setup=cdn#setup-http-headers) to send both headers below. In the browser console, `window.crossOriginIsolated` should be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

The page loads SQLite in `connect()`. [Open the file once](/frameworks/cdn#provider) and reuse that connection for both buttons.

```js
const { default: openDB } = await import(
  "https://cdn.jsdelivr.net/npm/web-sqlite-js@3.0.0/dist/index.js"
);
const db = await openDB("article-notes");
```

Look for `connection ??= await connect()` in the full file. The page closes it on `pagehide` and reads again on a return from the browser’s back/forward cache.

<details>
<summary>View the standalone index.html</summary>

<<< ../public/labs/cdn-notes.html

</details>

A local copy uses its own [origin](/storage#local-storage), so save a fresh phrase there. In [Web SQLite DevTools](/devtools), follow **article-notes → Tables → notes** to find it.

[Give each note a notebook and test what happens when a save fails](/blog/cdn-relational).
