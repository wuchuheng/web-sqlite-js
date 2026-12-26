import { gzipAsync } from "@gfx/zopfli";
import { transformSync } from "esbuild";
import binaryen from "binaryen";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const dir = "src/jswasm";
const source = readFileSync(`${dir}/sqlite3.wasm`);
// The private Worker never calls SQLite's C tests or Session changeset APIs.
// Review the export list before trimming a new upstream build.
const expectedSha256 =
  "956e1b6f6522f2f52e36855ebf3d2ce81a44dad8ce5df88a6a8873f3892201b1";
if (createHash("sha256").update(source).digest("hex") !== expectedSha256) {
  throw new Error(
    "SQLite WASM changed. Review the 3.55.0 Worker and export list.",
  );
}

const mod = binaryen.readBinary(source);
const unused =
  /^sqlite3(session_|changeset_|changegroup_|__wasm_test_|__wasm_SQLTester_)/;
const original = new WebAssembly.Module(source);
for (const { name } of WebAssembly.Module.exports(original)) {
  if (unused.test(name)) mod.removeExport(name);
}
mod.setFeatures(binaryen.Features.All);
binaryen.setOptimizeLevel(2);
binaryen.setShrinkLevel(2);
mod.optimize();
const wasm = new Uint8Array(mod.emitBinary());
mod.dispose();
if (!WebAssembly.validate(wasm))
  throw new Error("Invalid optimized SQLite WASM");

// Let Zopfli choose the block count for the entire SQLite binary.
const gzip = await gzipAsync(wasm, { blocksplittingmax: 0 });
if (!gunzipSync(gzip).equals(wasm)) {
  throw new Error("SQLite WASM failed the gzip round-trip check");
}

const proxy = transformSync(
  readFileSync(`${dir}/sqlite3-opfs-async-proxy.js`, "utf8"),
  { minify: true, format: "iife" },
);

writeFileSync(
  `${dir}/wasm-asset.js`,
  `export const wasmBase64 = "${Buffer.from(gzip).toString("base64")}";\n`,
);
writeFileSync(
  `${dir}/opfs-proxy-asset.js`,
  `export const opfsProxyContent = ${JSON.stringify(proxy.code)};\n`,
);
