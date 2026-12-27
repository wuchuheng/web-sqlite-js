import { createMutex } from "@/utils/mutex/mutex";

// Keep pending closes ahead of new opens when Vite reloads HomePage.vue.
export const runDatabaseWork = createMutex();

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
