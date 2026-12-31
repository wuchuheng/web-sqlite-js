import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const docs = fileURLToPath(new URL("../", import.meta.url));
export const source = (name: string) =>
  readFileSync(join(docs, "blog", name), "utf8");

export function component(chapter: string, filename: string) {
  const article = source(chapter + "-sqlite.md");
  assert.ok(article.includes("examples/" + filename));
  assert.ok(article.includes("examples/books.ts"));
  return source("examples/" + filename);
}

export const clients = [
  [
    "react",
    "React.tsx",
    "tsc",
    'import plugin from "@vitejs/plugin-react"',
    'import {createRoot} from "react-dom/client"; import App from "./App"; createRoot(document.querySelector("app-root")!).render(<App/>);',
  ],
  [
    "vue",
    "Vue.vue",
    "vue-tsc",
    'import plugin from "@vitejs/plugin-vue"',
    source("examples/vue-main.ts"),
  ],
  [
    "solid",
    "Solid.tsx",
    "tsc",
    'import plugin from "vite-plugin-solid"',
    'import {render} from "solid-js/web"; import App from "./App"; render(App,document.querySelector("app-root")!);',
  ],
  [
    "svelte",
    "Svelte.svelte",
    "svelte-check",
    'import {svelte as plugin} from "@sveltejs/vite-plugin-svelte"',
    'import {mount} from "svelte"; import App from "./App.svelte"; mount(App,{target:document.querySelector("app-root")!});',
  ],
  // ngc compiles the component. The extra import handles partially compiled
  // Angular libraries in this Vite harness outside the Angular CLI linker.
  [
    "angular",
    "Angular.ts",
    "ngc",
    "const plugin=()=>false",
    'import "@angular/compiler"; import {bootstrapApplication} from "@angular/platform-browser"; import {App} from "./App"; bootstrapApplication(App);',
  ],
] as const;
