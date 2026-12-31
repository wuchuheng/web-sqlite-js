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
import pkg from "../package.json" with { type: "json" };
import {
  checkReadme,
  releaseChannel,
  waitForPublished,
} from "./release-checks";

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
  await waitForPublished(
    () => view(`${name}@${channel}`, "version", "gitHead", "dist.integrity"),
    version,
    commit,
    expected,
  );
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
  if (channel === "latest") {
    checkCheckout();
    console.log(
      "If docs fail, retry npm run docs:update && npm run docs:deploy. Do not republish.",
    );
    execFileSync(process.execPath, [npm, "run", "docs:update", "--", version], {
      stdio: "inherit",
    });
    execFileSync(process.execPath, [npm, "run", "docs:deploy"], {
      stdio: "inherit",
    });
  }
}

async function release() {
  const [action, ...args] = process.argv.slice(2);
  assert(["check", "publish", "verify"].includes(action));
  if (action === "publish") {
    assert(
      args.shift() === channel,
      `This checkout has ${name}@${version} (${channel}). Nothing was published. ` +
        "Run the command from a clean release commit with the matching package.json version " +
        "(x.y.z-beta.n for beta, x.y.z for latest).",
    );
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
