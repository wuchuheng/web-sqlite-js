import { cpSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { dependencies } from "../package.json";

const root = resolve(__dirname, "../..");
export const cdnExample = resolve(root, "samples/cdn.html");

// Compare published example URLs, since the working tree may be ahead of npm.
export function buildCdnExample(outDir: string) {
  const expected = dependencies["web-sqlite-js"];
  for (const file of [
    "README.md",
    "vitepress-docs/getting-started.md",
    "samples/cdn.html",
    "vitepress-docs/.vitepress/theme/components/home-demo/HeroHeader.vue",
    "vitepress-docs/public/llms.txt",
  ]) {
    const source = readFileSync(resolve(root, file), "utf8");
    const versions = source.matchAll(/web-sqlite-js@([\w.-]+)/g);
    const matches = Array.from(versions, (match) => match[1]);
    const needsCdn = file.endsWith(".md") || file.endsWith(".html");
    if (
      !matches.length ||
      matches.some((version) => version !== expected) ||
      (needsCdn &&
        !source.includes(
          `https://cdn.jsdelivr.net/npm/web-sqlite-js@${expected}/dist/index.js`,
        ))
    ) {
      throw new Error(`Expected web-sqlite-js@${expected} in ${file}`);
    }
  }
  cpSync(cdnExample, resolve(outDir, "examples/cdn.html"));
}
