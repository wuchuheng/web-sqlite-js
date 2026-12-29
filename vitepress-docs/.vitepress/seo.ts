import type { HeadConfig, UserConfig } from "vitepress";

export const appName = "Web SQLite";
export const siteUrl = "https://web-sqlite-js.wuchuheng.com";
export const appDescription =
  "Run SQLite in your browser with web-sqlite-js. Save data locally in OPFS, reload the page and query it again. Try the SQL editor or start with JavaScript.";

export const pageMetadata: UserConfig["transformPageData"] = (page) => {
  if (page.relativePath === "404.md") return;
  const home = page.relativePath === "index.md";
  const path = page.relativePath.replace(/(^|\/)index\.md$/, "$1");
  const url = new URL(path.replace(/\.md$/, ""), siteUrl).href;
  const description = page.description || appDescription;
  const image = siteUrl + "/pwa-icon-512.png";
  const head: HeadConfig[] = (page.frontmatter.head ??= []);
  head.push(
    ["link", { rel: "canonical", href: url }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: appName }],
    ["meta", { property: "og:title", content: page.title }],
    ["meta", { property: "og:description", content: description }],
    ["meta", { property: "og:url", content: url }],
    ["meta", { property: "og:image", content: image }],
  );
  if (home) {
    head.push([
      "script",
      { type: "application/ld+json" },
      JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: appName,
        alternateName: "web-sqlite-js",
        url,
        mainEntity: {
          "@type": "SoftwareSourceCode",
          name: "web-sqlite-js",
          description,
          image,
          codeRepository: "https://github.com/wuchuheng/web-sqlite-js",
          sameAs: "https://www.npmjs.com/package/web-sqlite-js",
          programmingLanguage: "TypeScript",
          runtimePlatform: "Web browser",
          license:
            "https://github.com/wuchuheng/web-sqlite-js/blob/main/LICENSE",
        },
      }),
    ]);
  }
};
