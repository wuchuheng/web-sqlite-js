import { cpSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../..");
export const cdnExample = resolve(root, "samples/cdn.html");

// Compare published example URLs, since the working tree may be ahead of npm.
export function buildCdnExample(outDir: string) {
  const pins = new Set<string>();
  for (const file of [
    "README.md",
    "vitepress-docs/getting-started.md",
    "samples/cdn.html",
  ]) {
    const source = readFileSync(resolve(root, file), "utf8");
    const versions = source.matchAll(
      /web-sqlite-js@([^/\s]+)\/dist\/index\.js/g,
    );
    const matches = Array.from(versions, (match) => match[1]);
    if (!matches.length || matches.some((v) => !/^\d+\.\d+\.\d+$/.test(v))) {
      throw new Error(`Expected a pinned web-sqlite-js CDN import in ${file}`);
    }
    matches.forEach((version) => pins.add(version));
  }
  if (pins.size !== 1) {
    throw new Error(
      `Inconsistent CDN versions in README, Quick Start and sample: ${[...pins].join(", ")}`,
    );
  }
  cpSync(cdnExample, resolve(outDir, "examples/cdn.html"));
}
