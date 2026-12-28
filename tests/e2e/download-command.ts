import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { BrowserCommand } from "vitest/node";

type Snapshot = { name: string; digest: number[] };

declare module "vitest/browser" {
  interface BrowserCommands {
    downloadSnapshot(): Promise<Snapshot>;
  }
}

// The browser page cannot inspect the file Chrome saved to disk.
export const downloadSnapshot: BrowserCommand<[], Snapshot> = async ({
  page,
  iframe,
}) => {
  const [file] = await Promise.all([
    page.waitForEvent("download", { timeout: 10000 }),
    iframe.getByRole("button", { name: "Download SQLite" }).click(),
  ]);
  const bytes = await readFile(await file.path());
  return {
    name: file.suggestedFilename(),
    digest: Array.from(createHash("sha256").update(bytes).digest()),
  };
};
