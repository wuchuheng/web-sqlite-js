export const database = "article-notes";
export const releases = [
  {
    version: "1.0.0",
    migrationSQL: `CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY,
      body TEXT NOT NULL CHECK(length(trim(body)) > 0)
    )`,
  },
];

export const select = "SELECT body FROM notes ORDER BY id";
export const insert = "INSERT INTO notes(body) VALUES (?)";
