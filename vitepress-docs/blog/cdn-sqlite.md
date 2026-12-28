---
description: Save a note in Plain JavaScript via a CDN, display the bound SQLite query result and read the same row after a browser reload.
---

# How to Use SQLite in Plain HTML via a CDN

_Web SQLite project · 29 December 2026 · web-sqlite-js 2.6.1 · jsDelivr · Chromium 143_

Save a field observation from a single HTML file. There is no package installation. The page imports one versioned ES module when you first press a button.

## Prepare the page

Serve `index.html` over HTTPS or localhost with both isolation headers. The file includes its own styling and JavaScript. It needs a network path to jsDelivr.

<a href="/labs/cdn-notes.html" target="_blank" rel="noopener">Open the working page</a> or <a href="/labs/cdn-notes.html" download="index.html">download index.html</a>. No npm, bundler or provider is required. The [notes tutorial](/tutorials/notes#set-up-a-local-copy) has a Python server for a local copy. Keep the downloaded HTML as the only app file.

[Quick Start for native DOM](/getting-started?setup=cdn#setup-http-headers) shows where to put these response headers. Check the HTML document over HTTPS or localhost. `window.crossOriginIsolated` must be `true`.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

![A form action opens SQLite in the browser, runs a SELECT against the OPFS file and closes before the view updates](/diagrams/note-events.svg)

The page owns the displayed list. Each action opens the local file, runs the SQL and closes its own connection. This trades extra startup work for simple cleanup in a single-form example.

## Follow the two DOM events

Open the source below and find `async function notes`. The versioned import loads `https://cdn.jsdelivr.net/npm/web-sqlite-js@2.6.1/dist/index.js`. Try **Save** once and **Read notes** twice. Both paths use the same SQLite file.

<details>
<summary>View the standalone index.html</summary>

<<< ../public/labs/cdn-notes.html

</details>

The form's submit handler prevents navigation and copies the current fields to `FormData`. Read notes calls the same function with no argument. The list uses `textContent`, so an angle bracket in a note remains text.

With form data, `notes` binds the submitted text to `?` and inserts it. With no argument it skips the insert. In both cases the final query reads the rows in ID order. [Parameter binding](/essentials#parameter-binding) keeps quotes in the text from changing the SQL.

## Save once, read twice

Type `High tide` with a unique suffix, click **Save** once and wait for it to appear. Reload the same URL in the same profile. The list starts empty. Click **Read notes** twice. Your entry should appear exactly once.

![Field notes after a read shows High tide once under the empty input](/articles/notes-result.png)

The screenshot uses the single HTML file above. The empty input after reload and the saved row below it come from different places. Only the database knows the saved text.

If Save reports an error, choose **Read notes** before retrying. A commit can succeed even when the next query fails. Check the [reload experiment](/blog/sqlite-after-reload) for an independent test.

**Next** · [How to Use a Local Relational Database in Plain JavaScript via a CDN](/blog/cdn-relational) · [The Plain JavaScript via a CDN chapter](/frameworks/cdn)
