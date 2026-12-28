Use a fresh, disposable database. Returning to `0.0.0` **deletes the development file and its rows**.

```js
import openDB from "web-sqlite-js";

const db = await openDB("api-disposable-draft");
try {
  await db.devTool.release({
    version: "0.0.1",
    migrationSQL: "CREATE TABLE draft (body TEXT)",
  });
  try {
    console.log((await db.devTool.getInfo()).mode); // dev
  } finally {
    await db.devTool.rollback("0.0.0");
  }
  console.log((await db.devTool.getInfo()).version); // 0.0.0
} finally {
  await db.close();
}
```
