import { afterEach, expect, test, vi } from "vitest";
import {
  checkReadme,
  releaseChannel,
  waitForPublished,
} from "./release-checks";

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

const published = {
  version: "2.6.1",
  gitHead: "abc",
  "dist.integrity": "sha512-test",
};

const verify = (read: () => typeof published) =>
  waitForPublished(read, "2.6.1", "abc", "sha512-test");

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("waits for the npm tag to advance after a delayed release", async () => {
  vi.useFakeTimers();
  vi.spyOn(console, "log").mockImplementation(() => {});
  const available = Date.now() + 127_000;
  const read = vi.fn(() =>
    Date.now() < available ? { ...published, version: "2.6.0" } : published,
  );
  const checked = verify(read);
  await vi.advanceTimersByTimeAsync(120_000);
  expect(read).toHaveLastReturnedWith(
    expect.objectContaining({ version: "2.6.0" }),
  );
  await vi.runAllTimersAsync();
  await checked;
  expect(read).toHaveLastReturnedWith(published);
});

test("stops after five minutes with recovery instructions if the tag stays stale", async () => {
  vi.useFakeTimers();
  vi.spyOn(console, "log").mockImplementation(() => {});
  const start = Date.now();
  const result = expect(
    verify(() => ({ ...published, version: "2.6.0" })),
  ).rejects.toThrow(
    /latest points to 2.6.0, waiting for 2.6.1.*package:verify/,
  );
  await vi.runAllTimersAsync();
  await result;
  expect(Date.now() - start).toBe(300_000);
});

test.each(["gitHead", "dist.integrity"])(
  "rejects mismatched %s immediately once the version is visible",
  async (key) => {
    const read = vi.fn(() => ({ ...published, [key]: "wrong" }));
    await expect(verify(read)).rejects.toThrow(/differs/);
    expect(read).toHaveBeenCalledTimes(1);
  },
);
