---
description: Trace SQL work on a single browser connection with db.onLog and collect timings without recording user values.
---

# Logging

A search box feels slow. Before changing the query, use [`db.onLog`](/api/on-log) to count successful queries during a test search and see how long each takes in the SQLite worker.

## Trace one query {#trace}

This module runs two queries on the same connection. `db.onLog` returns an unsubscribe function called `stop` here. Calling `stop()` between queries means both run, but only the first reaches the listener.

```js
import openDB from "web-sqlite-js";

const db = await openDB("search-timing");
try {
  const timings = [];
  const stop = db.onLog(({ level, data }) => {
    if (level === "debug" && data?.source === "app") {
      timings.push(data.duration);
    }
  });
  try {
    await db.query("SELECT ? AS term", ["map"]);
  } finally {
    stop();
  }
  await db.query("SELECT ? AS term", ["maps"]);
  console.log(timings.length);
} finally {
  await db.close();
}
```

You should see `1`. Move the `"maps"` query directly after the `"map"` query inside the inner `try` block and run the module again. Now both queries finish before `stop()`, so you should see `2`.

## Read the timings

Replace `console.log(timings.length)` with `console.table(timings)`. Each value is the time in milliseconds the worker spent on one successful app SQL call. A `db.exec` call that runs a script produces one timing for the whole script. It excludes time waiting in the queue, receiving the reply and rendering the results. Many short queries can still make a search feel slow.

To check your search box, subscribe before a test search, await the results and call `stop()` in a `finally` block as above. The filter counts all successful app SQL calls logged on that connection during the search, including unrelated calls.

**Protect private values.** Log entries can include SQL and bound parameters. If you plan to share a timing trace, save only `data.duration` as in the example. To identify which statements ran, use test data to [inspect SQL and bindings in the console](/debugging#debug-mode).
