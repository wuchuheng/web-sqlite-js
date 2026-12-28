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

export async function waitForPublished(
  read: () => Record<string, string>,
  version: string,
  commit: string,
  integrity: string,
) {
  const channel = releaseChannel(version);
  let status = "";
  // npm can accept the upload minutes before the tag advances.
  for (const seconds of [0, 5, 10, 15, 30, 60, 60, 60, 60]) {
    if (seconds) {
      console.log(`${status}. Retrying in ${seconds}s…`);
      await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    }

    let data;
    try {
      data = read();
    } catch {
      status = `Could not read npm ${channel} for ${version}`;
      continue;
    }
    if (data.version !== version) {
      status = `npm ${channel} points to ${data.version}, waiting for ${version}`;
      continue;
    }

    assert.equal(
      data.gitHead,
      commit,
      "npm gitHead differs from the release commit",
    );
    assert.equal(
      data["dist.integrity"],
      integrity,
      "npm tarball differs from the tested file",
    );
    return;
  }

  throw new Error(
    `${status}. No Git tag was pushed. Keep the archive and run npm run package:verify from this commit. Do not publish again.`,
  );
}
