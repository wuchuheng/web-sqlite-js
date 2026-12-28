import { defineConfig } from "vite";
import { resolve } from "path";
import dts from "vite-plugin-dts";
import { sqliteWorkerPlugin } from "./scripts/sqlite-worker-plugin";

const adapters = ["react", "vue", "angular", "svelte", "solid"];
const sourceMap = process.env.SOURCE_MAP === "true";
const minify = process.env.MINIFY === "true"; // Disable minify as default value;

export default defineConfig({
  worker: {
    plugins: () => (minify ? [sqliteWorkerPlugin()] : []),
  },
  plugins: [
    dts({
      // Reading the package version must not move the public declarations under dist/src.
      entryRoot: "src",
      // Keep the Window augmentation, which declaration rollup discards.
      include: [
        "src/main.ts",
        "src/frameworks/*.ts",
        "src/global.d.ts",
        "src/types/DB.ts",
        "src/types/global.ts",
      ],
      compilerOptions: { types: ["vite/client", "node"] },
      beforeWriteFile: (filePath) => ({
        filePath: filePath.replace(/main\.d\.ts$/, "index.d.ts"),
      }),
      tsconfigPath: "./tsconfig.json",
    }),
  ],
  build: {
    lib: {
      entry: {
        index: resolve(__dirname, "src/main.ts"),
        ...Object.fromEntries(
          adapters.map((name) => [
            name,
            resolve(__dirname, `src/frameworks/${name}.ts`),
          ]),
        ),
      },
      name: "WebSqlite",
      formats: ["es"],
    },
    outDir: "dist",
    emptyOutDir: true, // Prevent removing dist directory during build
    rollupOptions: {
      // External dependencies that should not be bundled
      external: [
        "react",
        "vue",
        "@angular/core",
        "svelte",
        "svelte/store",
        "solid-js",
      ],
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "frameworks/[name]-[hash].js",
        banner: (chunk) => (chunk.name === "react" ? '"use client";' : ""),
      },
    },
    sourcemap: sourceMap,
    minify: minify ? "terser" : false,
    terserOptions: {
      compress: {
        dead_code: true,
        directives: false,
        passes: 3,
      },
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
});
