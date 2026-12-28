import { expect, test } from "vitest";
import { checkPublished, checkReadme, releaseChannel } from "./release-checks";

test("stable and beta packages have separate channels", () => {
  expect(releaseChannel("2.6.1")).toBe("latest");
  expect(releaseChannel("2.7.0-beta.1")).toBe("beta");
  expect(() => releaseChannel("2.7.0-rc.1")).toThrow();
});

test("README pins the packaged CDN file and keeps the install command unversioned", () => {
  const example =
    "npm install web-sqlite-js\nhttps://cdn.jsdelivr.net/npm/web-sqlite-js@2.6.1/dist/index.js";
  checkReadme(example, "2.6.1");
  expect(() => checkReadme(example, "2.6.2")).toThrow();
  expect(() =>
    checkReadme(example + "\nweb-sqlite-js@2.4.0-beta.1", "2.6.1"),
  ).toThrow();
  expect(() => checkReadme(example + "\n**Next release.**", "2.6.1")).toThrow();
  expect(() =>
    checkReadme(example.replace("js\n", "js@2.6.1\n"), "2.6.1"),
  ).toThrow();
});

test("tagging requires the selected npm channel to match the tested artifact and commit", () => {
  const record = {
    version: "2.6.1",
    gitHead: "abc",
    "dist.integrity": "sha512-test",
  };
  checkPublished(record, "2.6.1", "abc", "sha512-test");
  for (const key of Object.keys(record)) {
    expect(() =>
      checkPublished(
        { ...record, [key]: "wrong" },
        "2.6.1",
        "abc",
        "sha512-test",
      ),
    ).toThrow();
  }
});
