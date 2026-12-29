export const database = "article-books";
export const releases = [
  {
    version: "1.0.0",
    migrationSQL: `CREATE TABLE IF NOT EXISTS notebooks (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL UNIQUE CHECK(length(trim(name)) > 0)
    );
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY,
      notebook_id INTEGER NOT NULL REFERENCES notebooks(id),
      body TEXT NOT NULL CHECK(length(trim(body)) > 0)
    )`,
  },
];

export const createBook =
  "INSERT INTO notebooks(name) VALUES (?) ON CONFLICT(name) DO NOTHING";
export const insert = `INSERT INTO notes(notebook_id, body)
  SELECT id, ? FROM notebooks WHERE name = ?`;

export const select = `SELECT b.name || ' · ' || COALESCE(n.body, '(empty)') AS body
  FROM notebooks AS b LEFT JOIN notes AS n ON n.notebook_id = b.id
  ORDER BY b.id, n.id`;
