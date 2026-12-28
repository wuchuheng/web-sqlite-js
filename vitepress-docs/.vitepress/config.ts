import { defineConfig } from "vitepress";
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildCdnExample, cdnExample } from "./cdn-example";
import { withPwa } from "@vite-pwa/vitepress";
import { pwaOptions } from "./pwa";
import { isolationHeaders } from "./preview";
import { appDescription, appName, pageMetadata, siteUrl } from "./seo";

const licenses = new Map([
  ["/LICENSE.txt", resolve(__dirname, "../../LICENSE")],
  [
    "/web-sqlite-js.LICENSE.txt",
    resolve(__dirname, "../../node_modules/web-sqlite-js/LICENSE"),
  ],
]);

// https://vitepress.dev/reference/site-config
export default withPwa(
  defineConfig({
    title: appName,
    description: appDescription,
    transformPageData: pageMetadata,
    sitemap: {
      hostname: siteUrl,
      // Cloudflare redirects .html to the extensionless URL.
      transformItems: (items) =>
        items.map((item) => ({
          ...item,
          url: item.url.replace(/\.html$/, ""),
        })),
    },
    buildEnd: ({ outDir }) => {
      buildCdnExample(outDir);
      for (const [route, source] of licenses) {
        copyFileSync(source, resolve(outDir, route.slice(1)));
      }
    },
    srcExclude: ["api-examples.md", "markdown-examples.md"],
    markdown: {
      config(md) {
        const render = md.renderer.rules.image!;
        md.renderer.rules.image = (...args) => {
          const src = args[0][args[1]].attrGet("src") ?? "";
          const variant = src.replace(/\.svg$/, "-mobile.svg");
          const mobile =
            /^\/diagrams\/[a-z-]+\.svg$/.test(src) &&
            existsSync(resolve(__dirname, "../public" + variant))
              ? ` mobile="${variant}"`
              : "";
          return `<ImagePreviewer${mobile}>${render(...args)}</ImagePreviewer>`;
        };
      },
    },
    head: [
      ["link", { rel: "icon", type: "image/svg+xml", href: "/logo.svg" }],
      [
        "link",
        {
          rel: "icon",
          type: "image/png",
          sizes: "32x32",
          href: "/favicon-32x32.png",
        },
      ],
      [
        "link",
        {
          rel: "icon",
          type: "image/png",
          sizes: "16x16",
          href: "/favicon-16x16.png",
        },
      ],
      [
        "link",
        {
          rel: "apple-touch-icon",
          sizes: "180x180",
          href: "/apple-touch-icon.png",
        },
      ],
      [
        "link",
        {
          rel: "stylesheet",
          href: "/font-awesome/all.min.css",
        },
      ],
      ["meta", { name: "theme-color", content: "#f7f4ec" }],
    ],
    pwa: pwaOptions,
    vite: {
      resolve: {
        alias: {
          "@": resolve(__dirname, "../../src"),
        },
      },
      plugins: [
        {
          name: "docs-isolation-and-cdn-example",
          configureServer: (server) => {
            server.middlewares.use((req, res, next) => {
              res.setHeaders(new Headers(isolationHeaders));
              const route = req.url?.split("?")[0] ?? "";
              const license = licenses.get(route);
              if (license) {
                res.setHeader("Content-Type", "text/plain; charset=utf-8");
                res.end(readFileSync(license));
                return;
              }
              if (route === "/examples/cdn.html") {
                res.setHeader("Content-Type", "text/html; charset=utf-8");
                res.end(readFileSync(cdnExample));
                return;
              }
              next();
            });
          },
        },
      ],
    },
    themeConfig: {
      logo: "/logo.svg",
      search: { provider: "local" },
      outline: { level: [2, 3], label: "On this page" },
      nav: [
        { text: "Guide", link: "/getting-started" },
        { text: "API Reference", link: "/api" },
        {
          text: "Learn",
          items: [
            { text: "Tutorials", link: "/tutorials/" },
            { text: "Frameworks", link: "/frameworks/" },
            { text: "Examples", link: "/examples" },
          ],
        },
        { text: "Blog", link: "/blog/" },
        { text: "DevTools", link: "/devtools" },
      ],

      sidebar: [
        {
          text: "Getting started",
          items: [
            { text: "Try it online", link: "/#playground" },
            { text: "Why Web SQLite?", link: "/why" },
            { text: "Quick Start", link: "/getting-started" },
            { text: "Tutorials", link: "/tutorials/" },
            { text: "Frameworks", link: "/frameworks/" },
          ],
        },
        {
          text: "Fundamentals",
          items: [{ text: "CRUD & parameters", link: "/essentials" }],
        },
        {
          text: "Core concepts",
          items: [
            { text: "Transactions", link: "/transactions" },
            { text: "Persistent storage", link: "/storage" },
            { text: "Database migrations", link: "/releases" },
          ],
        },
        {
          text: "Integration",
          items: [
            { text: "Browser compatibility", link: "/browser-compatibility" },
            { text: "Deployment & HTTP headers", link: "/deployment" },
            { text: "Debugging & logging", link: "/debugging" },
            { text: "DevTools extension", link: "/devtools" },
          ],
        },
        {
          text: "Resources",
          items: [
            { text: "API Reference", link: "/api" },
            { text: "Examples", link: "/examples" },
            { text: "Blog", link: "/blog/" },
            { text: "Troubleshooting & FAQ", link: "/troubleshooting" },
          ],
        },
      ],

      socialLinks: [
        { icon: "github", link: "https://github.com/wuchuheng/web-sqlite-js" },
      ],

      footer: {
        message:
          'Source and docs · <a href="/LICENSE.txt">MIT + NO CLAUDE</a> · Playground dependency · <a href="/web-sqlite-js.LICENSE.txt">MIT + NO CLAUDE</a>',
        copyright: "Copyright © 2025-present wuchuheng",
      },
    },
  }),
);
