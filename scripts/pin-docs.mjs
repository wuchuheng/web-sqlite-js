import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const [version, ...paths] = process.argv.slice(2);
assert.match(version, /^\d+\.\d+\.\d+(-beta\.\d+)?$/);
assert(paths.length);
const tracked = execFileSync("git", ["ls-files", "-z", "--", ...paths], {
  encoding: "utf8",
});
const pin = /web-sqlite-js@\d+\.\d+\.\d+(-beta\.\d+)?/g;
for (const file of tracked.split("\0")) {
  if (!/\.(md|html|txt)$/.test(file)) continue;
  const source = readFileSync(file, "utf8");
  const updated = source.replace(pin, `web-sqlite-js@${version}`);
  if (updated !== source) writeFileSync(file, updated);
}
