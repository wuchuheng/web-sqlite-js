import { gzipAsync } from "@gfx/zopfli";
import { transformSync } from "esbuild";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const dir = "src/jswasm";
const optimizedPath = `${dir}/sqlite3.wasm.tmp`;
const wasm = readFileSync(optimizedPath);
unlinkSync(optimizedPath);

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
