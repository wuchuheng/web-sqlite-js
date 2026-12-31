import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkFirstQuery } from "./check-first-query";
import { dependencies } from "../vitepress-docs/package.json" with { type: "json" };

const cwd = mkdtempSync(join(tmpdir(), "web-sqlite-published-"));
try {
  writeFileSync(join(cwd, "package.json"), '{"private":true,"type":"module"}');
  const published = JSON.parse(
    execFileSync(
      "npm",
      [
        "view",
        "web-sqlite-js@latest",
        "version",
        "gitHead",
        "dist.integrity",
        "--prefer-online",
        "--json",
      ],
      { cwd, encoding: "utf8" },
    ),
  );
  execFileSync(
    "npm",
    ["install", "--ignore-scripts", "--no-fund", "--no-audit", "web-sqlite-js"],
    { cwd, stdio: "inherit" },
  );
  const installed = JSON.parse(
    readFileSync(join(cwd, "package-lock.json"), "utf8"),
  ).packages["node_modules/web-sqlite-js"];
  console.log(
    "npm latest",
    published,
    "site pin",
    dependencies["web-sqlite-js"],
    "installed",
    installed.version,
  );
  assert.equal(published.version, installed.version);
  assert.equal(installed.integrity, published["dist.integrity"]);
  await checkFirstQuery(cwd);
  await checkFirstQuery(cwd, true);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
