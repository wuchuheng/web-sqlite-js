export async function notes(entry?: FormData) {
  const { default: openDB } = await import("web-sqlite-js");
  const db = await openDB("article-books");
  try {
    await db.exec("PRAGMA foreign_keys = ON");
    await db.exec(`CREATE TABLE IF NOT EXISTS notebooks (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL UNIQUE CHECK(length(trim(name)) > 0)
    )`);
    await db.exec(`CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY,
      notebook_id INTEGER NOT NULL REFERENCES notebooks(id),
      body TEXT NOT NULL CHECK(length(trim(body)) > 0)
    )`);

    if (entry) {
      const name = String(entry.get("book") ?? "").trim();
      const body = String(entry.get("body") ?? "");
      await db.transaction(async (tx) => {
        await tx.exec(
          "INSERT INTO notebooks(name) VALUES (?) ON CONFLICT(name) DO NOTHING",
          [name],
        );
        await tx.exec(
          "INSERT INTO notes(notebook_id, body) SELECT id, ? FROM notebooks WHERE name = ?",
          [body, name],
        );
      });
    }

    const rows = await db.query<{ name: string; body: string | null }>(
      `SELECT b.name, n.body
       FROM notebooks AS b LEFT JOIN notes AS n ON n.notebook_id = b.id
       ORDER BY b.id, n.id`,
    );
    return rows.map((row) => row.name + " · " + (row.body ?? "(empty)"));
  } finally {
    await db.close();
  }
}
