import type { DefaultTheme } from "vitepress";

export const chromeStore =
  "https://chromewebstore.google.com/detail/web-sqlite-devtools/gacoipdgbohogohjdofcnbflcfldidfh";

const environments = [
  ["cdn", "HTML + CDN", "openDB"],
  ["react", "React", "SqlProvider"],
  ["vue", "Vue 3", "createSql"],
  ["solid", "SolidJS", "SqlProvider"],
  ["svelte", "Svelte", "provideSql"],
  ["angular", "Angular", "provideSql"],
  ["next", "Next.js", "SqlProvider"],
  ["nuxt", "Nuxt", "createSql"],
] as const;

function frameworkMenu(current?: string): DefaultTheme.SidebarItem {
  return {
    text: "Frameworks",
    items: [
      { text: "Overview", link: "/frameworks/" },
      ...environments.map(([id, text, provider]) => {
        const link = "/frameworks/" + id;
        if (id !== current) return { text, link };
        const operations =
          id === "cdn"
            ? ["db.query", "Read one row", "db.exec", "db.transaction"]
            : id === "angular"
              ? ["sql.query", "sql.first", "sql.exec", "sql.transaction"]
              : ["useQuery", "useFirst", "useExec", "useTransaction"];
        return {
          text,
          link,
          collapsed: false,
          items: [
            ...(id === "cdn"
              ? []
              : [{ text: "Try the todo app", link: link + "#todos" }]),
            {
              text: id === "cdn" ? "Getting started" : "Run it in your project",
              link: link + "#start-with-one-form",
            },
            { text: provider, link: link + "#provider" },
            ...(id === "cdn" || id === "angular"
              ? []
              : [{ text: "useDb", link: link + "#db" }]),
            { text: operations[0], link: link + "#query" },
            { text: operations[1], link: link + "#first" },
            { text: operations[2], link: link + "#exec" },
            ...(id === "cdn"
              ? [{ text: "Build a todo app", link: link + "#todos" }]
              : []),
            { text: operations[3], link: link + "#transaction" },
            { text: "First query guide", link: "/blog/" + id + "-sqlite" },
            {
              text: "Local relational data",
              link: "/blog/" + id + "-relational",
            },
          ],
        };
      }),
    ],
  };
}

const docs = [
  {
    text: "Get started",
    items: [
      { text: "Try it online", link: "/#practice" },
      { text: "Quick Start", link: "/getting-started" },
      { text: "Why Web SQLite?", link: "/why" },
      { text: "Examples", link: "/examples" },
    ],
  },
  {
    text: "Build your app",
    items: [
      { text: "CRUD & parameters", link: "/essentials" },
      { text: "Transactions", link: "/transactions" },
      { text: "Persistent storage", link: "/storage" },
      { text: "Database migrations", link: "/releases" },
    ],
  },
  {
    text: "Deploy & debug",
    items: [
      { text: "Browser compatibility", link: "/browser-compatibility" },
      { text: "Deployment & HTTP headers", link: "/deployment" },
      { text: "Debugging & logging", link: "/debugging" },
      { text: "Troubleshooting & FAQ", link: "/troubleshooting" },
    ],
  },
];

export const nav: DefaultTheme.NavItem[] = [
  {
    text: "Docs",
    link: "/getting-started",
    activeMatch:
      "^(" +
      docs.flatMap((group) => group.items.map((item) => item.link)).join("|") +
      ")$",
  },
  { text: "Tutorials", link: "/tutorials/", activeMatch: "^/tutorials/" },
  { text: "Frameworks", link: "/frameworks/", activeMatch: "^/frameworks/" },
  { text: "API", link: "/api", activeMatch: "^/api(/|$)" },
  { text: "DevTools", link: "/devtools" },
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
        { text: "Today's tasks", link: "/tutorials/todos" },
        { text: "React hooks in practice", link: "/tutorials/hooks" },
        { text: "Snapshot lab", link: "/tutorials/backup" },
      ],
    },
  ],
  // A separate sidebar per chapter closes the previous one on client navigation.
  ...Object.fromEntries(
    environments.map(([id]) => ["/frameworks/" + id, [frameworkMenu(id)]]),
  ),
  "/frameworks/": [
    frameworkMenu(),
    {
      text: "Adapters",
      items: [
        { text: "Install & connect", link: "/frameworks/#adapters" },
        { text: "Queries & writes", link: "/frameworks/#operations" },
        { text: "Adding a task", link: "/frameworks/#signatures" },
        { text: "Angular service", link: "/frameworks/#angular-service" },
        { text: "Retry a read", link: "/frameworks/#retry-a-read" },
        { text: "useExec examples", link: "/frameworks/#typed-writes" },
      ],
    },
  ],
  "/blog/": [
    {
      text: "Blog",
      items: [
        { text: "All articles", link: "/blog/" },
        {
          text: "Did SQLite save that row?",
          link: "/blog/sqlite-after-reload",
        },
      ],
    },
    {
      text: "First query",
      items: environments.map(([id, text]) => ({
        text,
        link: "/blog/" + id + "-sqlite",
        docFooterText: text + " · First query",
      })),
    },
    {
      text: "Local relational data",
      items: environments.map(([id, text]) => ({
        text,
        link: "/blog/" + id + "-relational",
        docFooterText: text + " · Local relational data",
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
      text: "Chrome DevTools",
      items: [
        { text: "Get started", link: "/devtools" },
        { text: "Chrome Web Store", link: chromeStore },
        { text: "Open Playground", link: "/#practice" },
        { text: "Find an example’s database", link: "/devtools#examples" },
      ],
    },
    {
      text: "Debug your app",
      items: [
        {
          text: "Missing database?",
          link: "/devtools#why-is-the-database-missing",
        },
        { text: "SQL logs", link: "/debugging" },
        { text: "Developer tools API", link: "/api#db-devtool" },
      ],
    },
  ],
  // Flat pages such as api.md and devtools.md must match before this fallback.
  "/": docs,
};
