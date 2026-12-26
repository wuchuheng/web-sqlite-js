async function runQuery() {
  const { default: openDB } = await import("web-sqlite-js");
  const db = await openDB("quick-start");
  try {
    await db.exec(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, username TEXT, email TEXT
    )`);
    await db.exec("INSERT OR IGNORE INTO users VALUES (?, ?, ?)", [
      1,
      "Alice",
      "alice@example.com",
    ]);
    const rows = await db.query("SELECT * FROM users WHERE id = ?", [1]);
    console.log(rows);
  } finally {
    await db.close();
  }
}
