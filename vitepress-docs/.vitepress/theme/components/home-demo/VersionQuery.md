```js
import openDB from "web-sqlite-js";

const db = await openDB("quick-start");
try {
  const rows = await db.query("SELECT sqlite_version() AS version");
  console.log(rows[0].version);
} finally {
  await db.close();
}
```
