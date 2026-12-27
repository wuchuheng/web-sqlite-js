import { describe, test, expect } from "vitest";
import openDB from "web-sqlite-js";

describe("web-sqlite-js e2e tests — OPFS integration", () => {
  test("creates metadata and opens the initial version under the short name", async () => {
    const name = crypto.randomUUID();
    const db = await openDB(name + ".sqlite3");
    try {
      expect(await db.devTool.getInfo()).toMatchObject({
        filename: name,
        version: "0.0.0",
        mode: "release",
      });
      const [main] = await db.query<{ file: string }>(
        "SELECT file FROM pragma_database_list WHERE name = 'main'",
      );
      expect(main.file.replace(/^\//, "")).toBe(
        `${name}/versions/0.0.0.sqlite3`,
      );
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle(name);
      const versions = await dir.getDirectoryHandle("versions");
      const metadata = await dir.getFileHandle("metadata.sqlite3");
      expect((await metadata.getFile()).size).toBeGreaterThan(100);
      expect((await versions.getFileHandle("0.0.0.sqlite3")).kind).toBe("file");
      await expect(
        root.getDirectoryHandle(name + ".sqlite3"),
      ).rejects.toMatchObject({
        name: "NotFoundError",
      });
    } finally {
      await db.close();
    }
  });
});
