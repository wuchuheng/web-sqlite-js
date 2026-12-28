export async function notes(entry?: FormData) {
  const { default: openDB } = await import("web-sqlite-js");
  const db = await openDB("article-notes");
  try {
    await db.exec(`CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY, body TEXT NOT NULL CHECK(length(trim(body)) > 0)
    )`);
    if (entry) {
      await db.exec("INSERT INTO notes(body) VALUES (?)", [
        String(entry.get("body") ?? ""),
      ]);
    }

    const rows = await db.query<{ body: string }>(
      "SELECT body FROM notes ORDER BY id",
    );
    return rows.map((row) => row.body);
  } finally {
    await db.close();
  }
}
