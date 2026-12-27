import { createMutex } from "@/utils/mutex/mutex";

// Keep pending closes ahead of new opens when Vite reloads HomePage.vue.
export const runDatabaseWork = createMutex();

const usersTable =
  "users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, email TEXT)";
const insertUsers = "INSERT INTO main.users (id, username, email)";
const sampleRows = "(1, 'foo', 'foo@domain.com'), (2, 'bar', 'bar@domain.com')";
export const createUsers = `CREATE TABLE ${usersTable}`;
export const seedUsers = `${insertUsers} VALUES ${sampleRows}`;

const playbackRelease = {
  version: "1.0.0",
  migrationSQL: `CREATE TABLE IF NOT EXISTS ${usersTable};`,
  seedSQL: `${insertUsers}
SELECT * FROM (VALUES ${sampleRows})
WHERE NOT EXISTS (SELECT 1 FROM main.users);`,
};

export async function openDemoDatabase(name: string) {
  const { openDB } = await import("web-sqlite-js");
  if (name !== "local-playback") return openDB(name);
  try {
    return await openDB(name, { releases: [playbackRelease] });
  } catch (error) {
    // beta.1 has no error code for an active dev copy on the old baseline.
    // Only reopen that branch. Surface SQL errors and release conflicts.
    if (
      !(error instanceof Error) ||
      !/^Development version \d+\.\d+\.\d+ is active\./.test(error.message) ||
      !error.message.includes('db.devTool.rollback("0.0.0")')
    )
      throw error;
    return openDB(name);
  }
}

// Resolve SQLite's live main database, including after a development version switch.
export async function activeFile(
  connection: { query<T>(sql: string): Promise<T[]> },
  name: string,
) {
  const [main] = await connection.query<{ file: string }>(
    "SELECT file FROM pragma_database_list WHERE name = 'main'",
  );
  const path = main?.file.replace(/^\//, "") ?? "";
  const prefix = `${name}/versions/`;
  const filename = path.slice(prefix.length);
  const match = /^(\d+\.\d+\.\d+)(?:\.dev)?\.sqlite3$/.exec(filename);
  if (!path.startsWith(prefix) || !match) {
    throw new Error("The active database is outside the Playground directory.");
  }
  return { filename, version: match[1] };
}
