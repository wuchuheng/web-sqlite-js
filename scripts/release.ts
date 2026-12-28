import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import pkg from "../package.json" with { type: "json" };
import { checkPublished, checkReadme, releaseChannel } from "./release-checks";

const { name, version } = pkg;
const channel = releaseChannel(version);
const tag = `v${version}`;
const output = resolve("tmp/release");
const tarball = join(output, `${name}-${version}.tgz`);
const registry = "--registry=https://registry.npmjs.org/";
const npm = process.env.npm_execpath ?? "";
assert(npm, "Run the package scripts with npm");

const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8" }).trim();
const commit = git("rev-parse", "HEAD");

function checkCheckout() {
  assert.equal(git("rev-parse", "HEAD"), commit, "HEAD changed during release");
  const changes = git("status", "--porcelain", "--untracked-files=normal");
  assert(!changes, `Commit or set aside changes before releasing.\n${changes}`);
}

function view(spec: string, ...fields: string[]) {
  const json = execFileSync(
    process.execPath,
    [npm, "view", spec, ...fields, "--json", "--prefer-online", registry],
    { encoding: "utf8" },
  );
  return JSON.parse(json);
}

function pack() {
  const dir = mkdtempSync(join(tmpdir(), "web-sqlite-release-"));
  try {
    for (const file of ["README.md", "LICENSE", ...pkg.files]) {
      cpSync(file, join(dir, file), { recursive: true });
    }
    // npm may read a tarball from outside the checkout when publishing.
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ ...pkg, gitHead: commit }, null, 2) + "\n",
    );
    mkdirSync(output, { recursive: true });
    rmSync(tarball, { force: true });
    execFileSync(
      process.execPath,
      [npm, "pack", "--ignore-scripts", "--pack-destination", output],
      { cwd: dir, stdio: "inherit" },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function integrity() {
  return (
    "sha512-" +
    createHash("sha512").update(readFileSync(tarball)).digest("base64")
  );
}

async function verify(expected: string) {
  const attempts = 7;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const data = view(
        `${name}@${channel}`,
        "version",
        "gitHead",
        "dist.integrity",
      );
      checkPublished(data, version, commit, expected);
      break;
    } catch (error) {
      if (attempt === attempts) throw error;
      console.log("Waiting for npm registry metadata…");
      await wait(5000);
    }
  }
  const ref = `refs/tags/${tag}`;
  if (git("tag", "--list", tag)) {
    assert.equal(git("rev-list", "-1", ref), commit, `Conflicting ${tag}`);
  } else {
    git("tag", tag, commit);
  }
  git("push", "origin", ref);
  console.log(
    `Verified ${name}@${version} (${channel}) and pushed ${tag} at ${commit}.`,
  );
}

async function release() {
  const [action, ...args] = process.argv.slice(2);
  assert(["check", "publish", "verify"].includes(action));
  if (action === "publish") {
    assert.equal(args.shift(), channel, `Use the ${channel} release command`);
  }
  const dryRun = args[0] === "--dry-run" || !!process.env.npm_config_dry_run;
  if (args[0] === "--dry-run") args.shift();
  assert(
    !args.length && !(action === "verify" && dryRun),
    "Unexpected arguments",
  );
  // Dry runs still need a real local pack and consumer install.
  delete process.env.npm_config_dry_run;
  checkCheckout();
  if (action === "verify") return verify(integrity());

  const publish = action === "publish" && !dryRun;
  checkReadme(readFileSync("README.md", "utf8"), version);
  if (publish) {
    const versions: string[] = view(name, "versions");
    assert(
      !versions.includes(version),
      `${version} already exists. Use package:verify to finish tagging.`,
    );
    assert(!git("tag", "--list", tag), `${tag} already exists locally`);
    assert(
      !git("ls-remote", "--tags", "origin", `refs/tags/${tag}`),
      `${tag} already exists on origin`,
    );
  }

  execFileSync(process.execPath, [npm, "test"], { stdio: "inherit" });
  checkCheckout();
  pack();
  const expected = integrity();
  const { checkTarball } = await import("./check-tarball");
  await checkTarball(tarball, version, commit);
  checkCheckout();
  assert.equal(integrity(), expected, "Tarball changed during checks");
  console.log(`Verified ${tarball}\n${commit}\n${expected}`);
  if (!publish) return;

  execFileSync(
    process.execPath,
    [npm, "publish", tarball, "--access", "public", "--tag", channel, registry],
    { stdio: "inherit" },
  );
  console.log(
    "If verification or tagging fails, run npm run package:verify from this commit.",
  );
  await verify(expected);
}

await release().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
