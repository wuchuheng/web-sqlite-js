export type Todo = { id: number; title: string };

export const releases = [
  {
    version: "1.0.0",
    migrationSQL: `CREATE TABLE todos (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL UNIQUE CHECK(length(title) > 0)
    )`,
  },
];

export const all = "SELECT id, title FROM todos ORDER BY id";
export const newest = "SELECT id, title FROM todos ORDER BY id DESC LIMIT 1";
export const insert = "INSERT INTO todos(title) VALUES (?)";

export function titles(form: HTMLFormElement) {
  return String(new FormData(form).get("title") ?? "")
    .split(",")
    .map((title) => title.trim());
}

export function explain(reason: unknown) {
  const message = String(reason);
  if (message.includes("UNIQUE constraint"))
    return "Duplicate task. None of these tasks were added.";
  if (message.includes("CHECK constraint"))
    return "Enter a title for each task.";
  return message;
}
