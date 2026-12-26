import { defineConfig } from "vite";

export const isolationHeaders = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

// VitePress's preview server doesn't send the isolation headers required by SQLite.
export default defineConfig({
  appType: "mpa",
  build: { outDir: ".vitepress/dist" },
  preview: { headers: isolationHeaders },
});
