import assert from "node:assert/strict";

export function releaseChannel(version: string) {
  const match = /^\d+\.\d+\.\d+(-beta\.\d+)?$/.exec(version);
  assert(match, "Expected a stable version or x.y.z-beta.n");
  return match[1] ? "beta" : "latest";
}

export function checkReadme(readme: string, version: string) {
  assert.match(readme, /^npm install web-sqlite-js$/m);
  assert.doesNotMatch(readme, /\bNext release\b/i);
  assert(
    readme.includes(
      `https://cdn.jsdelivr.net/npm/web-sqlite-js@${version}/dist/index.js`,
    ),
    `Update the README CDN import to ${version}`,
  );
  for (const [, pin] of readme.matchAll(/web-sqlite-js@([\w.-]+)/g)) {
    assert.equal(pin, version, `Unexpected README version ${pin}`);
  }
}

export function checkPublished(
  metadata: Record<string, string>,
  version: string,
  commit: string,
  integrity: string,
) {
  assert.equal(
    metadata.version,
    version,
    "npm dist-tag has a different version",
  );
  assert.equal(
    metadata.gitHead,
    commit,
    "npm gitHead differs from the release commit",
  );
  assert.equal(
    metadata["dist.integrity"],
    integrity,
    "npm tarball differs from the tested file",
  );
}
