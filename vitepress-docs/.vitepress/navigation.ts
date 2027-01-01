import type { DefaultTheme } from "vitepress";

export const chromeStore =
  "https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh";

const environments = [
  ["cdn", "HTML + CDN"],
  ["react", "React"],
  ["vue", "Vue 3"],
  ["angular", "Angular"],
  ["solid", "SolidJS"],
  ["svelte", "Svelte"],
  ["next", "Next.js"],
  ["nuxt", "Nuxt"],
] as const;

const docs = [
  {
    text: "Quick Start",
    collapsed: false,
    items: [
      { text: "Why Web SQLite?", link: "/why" },
      { text: "Try it online", link: "/#practice" },
      { text: "Installation", link: "/getting-started" },
      { text: "Your first query", link: "/getting-started#usage" },
    ],
  },
  {
    text: "Basic Usage",
    collapsed: false,
    items: [
      { text: "Open a database", link: "/opening" },
      { text: "CRUD & parameters", link: "/essentials" },
      { text: "Transactions", link: "/transactions" },
      { text: "Persistent storage", link: "/storage" },
      { text: "Examples", link: "/examples" },
    ],
  },
  {
    text: "Frameworks",
    collapsed: false,
    items: [
      { text: "Overview", link: "/frameworks/" },
      { text: "Vanilla JavaScript", link: "/frameworks/vanilla" },
      ...environments.map(([id, text]) => ({
        text,
        link: "/frameworks/" + id,
      })),
    ],
  },
  {
    text: "Advanced Features",
    collapsed: true,
    items: [
      { text: "Database migrations", link: "/releases" },
      { text: "Database backup", link: "/backup" },
      { text: "Change notifications", link: "/changes" },
      { text: "Logging", link: "/logging" },
      { text: "Version management", link: "/versions" },
    ],
  },
  {
    text: "Deployment & Troubleshooting",
    collapsed: true,
    items: [
      { text: "Browser compatibility", link: "/browser-compatibility" },
      { text: "Deployment", link: "/deployment" },
      { text: "HTTP headers", link: "/deployment#headers" },
      { text: "Debugging", link: "/debugging" },
      { text: "Troubleshooting & FAQ", link: "/troubleshooting" },
    ],
  },
];

const docPaths = docs.flatMap(({ items }) =>
  items.map(({ link }) => link).filter((link) => !link.includes("#")),
);

export const nav: DefaultTheme.NavItem[] = [
  {
    text: "Docs",
    link: "/getting-started",
    activeMatch: "^(" + docPaths.join("|") + ")$",
  },
  { text: "Tutorials", link: "/tutorials/", activeMatch: "^/tutorials/" },
  { text: "API Reference", link: "/api", activeMatch: "^/api(/|$)" },
  { text: "DevTools", link: "/devtools", activeMatch: "^/devtools(/|$)" },
  { text: "Blog", link: "/blog/", activeMatch: "^/blog/" },
];

export const sidebar: DefaultTheme.Sidebar = {
  "/tutorials/": [
    {
      text: "Tutorials",
      items: [
        { text: "All projects", link: "/tutorials/" },
        { text: "Field notes in three steps", link: "/tutorials/steps" },
        { text: "Field notes", link: "/tutorials/notes" },
        { text: "My tasks", link: "/tutorials/todos" },
        { text: "React hooks in practice", link: "/tutorials/hooks" },
        { text: "Snapshot lab", link: "/tutorials/backup" },
      ],
    },
  ],
  "/blog/": [
    {
      text: "Blog",
      items: [
        { text: "All articles", link: "/blog/" },
        { text: "React Todo and DevTools", link: "/blog/react-sqlite-wasm" },
        {
          text: "Did SQLite save that row?",
          link: "/blog/sqlite-after-reload",
        },
      ],
    },
    {
      text: "Build a notes app",
      items: environments.map(([id, text]) => ({
        text,
        link: "/blog/" + id + "-sqlite",
        docFooterText: text + " notes app",
      })),
    },
  ],
  "/api": [
    {
      text: "API Reference",
      items: [
        { text: "Method index", link: "/api" },
        { text: "openDB", link: "/api/open-db" },
        { text: "db.exec", link: "/api/exec" },
        { text: "db.query", link: "/api/query" },
        { text: "db.transaction", link: "/api/transaction" },
        { text: "db.export", link: "/api/export" },
        { text: "db.download", link: "/api/download" },
        { text: "db.close", link: "/api/close" },
        { text: "db.onLog", link: "/api/on-log" },
        { text: "db.onChange", link: "/api/on-change" },
      ],
    },
    {
      text: "db.devTool",
      items: [
        { text: "execute", link: "/api/execute" },
        { text: "openCursor", link: "/api/open-cursor" },
        { text: "getInfo", link: "/api/get-info" },
        { text: "getReleases", link: "/api/get-releases" },
        { text: "previewSeed", link: "/api/preview-seed" },
        { text: "release", link: "/api/release" },
        { text: "rollback", link: "/api/rollback" },
      ],
    },
  ],
  "/devtools": [
    {
      text: "Get started",
      items: [
        { text: "Install and inspect", link: "/devtools" },
        { text: "Chrome Web Store", link: chromeStore },
        { text: "Open Playground", link: "/#practice" },
      ],
    },
    {
      text: "Using DevTools",
      items: [
        { text: "Tables and frames", link: "/devtools/tables" },
        { text: "SQL editor and logs", link: "/devtools/query" },
        { text: "Versions and files", link: "/devtools/versions" },
      ],
    },
    {
      text: "Troubleshooting",
      items: [
        { text: "Missing database?", link: "/devtools/troubleshooting" },
        { text: "Debug your app", link: "/debugging" },
      ],
    },
    {
      text: "Extension development",
      items: [
        { text: "SDK and offscreen documents", link: "/devtools/extensions" },
        { text: "Developer tools API", link: "/api#db-devtool" },
      ],
    },
  ],
  // Flat pages such as api.md and devtools.md must match before this fallback.
  "/": docs,
};
