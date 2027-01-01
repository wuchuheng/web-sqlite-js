// Compile the same components that readers copy and the full toolchain checks run.
import { transformSync as babel } from "@babel/core";
import { build, transformSync } from "esbuild";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "svelte/compiler";
import { parse, compileScript } from "vue/compiler-sfc";
import { clients, component, source } from "./chapter-sources";

const docs = fileURLToPath(new URL("../", import.meta.url));
const outdir = join(docs, "public/demos");
const cache = join(docs, ".vitepress/cache");
mkdirSync(cache, { recursive: true });
const root = mkdtempSync(join(cache, "entries-"));
const entries: Record<string, string> = {};

function compilePanel(id: string, filename: string, code: string) {
  if (id === "vue") {
    const parsed = parse(code, { filename });
    if (parsed.errors.length) throw parsed.errors[0];
    return compileScript(parsed.descriptor, { id, inlineTemplate: true })
      .content;
  }
  if (id === "svelte")
    return compile(code, { filename, generate: "client" }).js.code;
  if (id === "solid") {
    const jsx = transformSync(code, { loader: "tsx", jsx: "preserve" }).code;
    const compiled = babel(jsx, {
      filename,
      presets: ["babel-preset-solid"],
      configFile: false,
      babelrc: false,
    });
    if (!compiled?.code) throw new Error("Empty Solid component");
    return compiled.code;
  }
  return code;
}

try {
  for (const [id, filename, , , main] of clients) {
    const variants = ["books", "todos"];
    if (id === "react") variants.push("simple-todos");
    for (const variant of variants) {
      const name = id + "-" + variant;
      const dir = join(root, name);
      mkdirSync(dir);
      const adapter = variant === "todos";
      const example = (file: string) =>
        readFileSync(join(docs, "frameworks/examples", file), "utf8");
      const panel =
        variant === "simple-todos"
          ? source("examples/Todo.tsx")
          : adapter
            ? example(filename)
            : component(id, filename);
      const app = id === "react" ? "App.tsx" : "App.ts";
      writeFileSync(join(dir, app), compilePanel(id, filename, panel));
      if (adapter) writeFileSync(join(dir, "todos.ts"), example("todos.ts"));
      else if (variant === "books")
        writeFileSync(join(dir, "store.ts"), source("examples/books.ts"));
      const start = adapter && id === "vue" ? example("vue-main.ts") : main;
      entries[name] = join(dir, "main.tsx");
      writeFileSync(
        entries[name],
        start.replace(/\.\/(App\.svelte|App\.vue)/, "./App"),
      );
    }
  }

  const result = await build({
    entryPoints: entries,
    outdir,
    bundle: true,
    format: "esm",
    splitting: true,
    minify: true,
    jsx: "automatic",
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
    define: {
      "process.env.NODE_ENV": '"production"',
      ngDevMode: "false",
      __VUE_OPTIONS_API__: "true",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
    },
    write: false,
  });
  // Only replace the generated directory once all examples compile successfully.
  rmSync(outdir, { force: true, recursive: true });
  mkdirSync(outdir, { recursive: true });
  for (const file of result.outputFiles)
    writeFileSync(file.path, file.contents);
  for (const name of Object.keys(entries)) {
    const title = name.endsWith("-todos") ? "Todo list" : "Field notes";
    writeFileSync(
      join(outdir, name + ".html"),
      `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · ${name.split("-")[0]}</title><link rel="stylesheet" href="/labs/${name.endsWith("-todos") ? "todos" : "field"}.css"></head>
<body><app-root id="app"></app-root><script type="module" src="/demos/${name}.js"></script></body></html>`,
    );
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
