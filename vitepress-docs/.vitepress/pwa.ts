import { resolve } from "path";
import type { PwaOptions } from "@vite-pwa/vitepress";
import { appDescription, appName } from "./seo";

export const pwaOptions: PwaOptions = {
  outDir: resolve(__dirname, "dist"),
  registerType: "autoUpdate",
  manifest: {
    id: "/",
    name: appName,
    short_name: appName,
    description: appDescription,
    theme_color: "#f7f4ec",
    background_color: "#f7f4ec",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    icons: [
      {
        src: "/pwa-icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/pwa-icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/pwa-icon-192-maskable.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/pwa-icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  },
  workbox: {
    globPatterns: ["**/*.{js,css,ico,png,svg,webp,woff2,ttf,otf,json}"],
    // A returning reader should get the new navigation on the first online visit.
    globIgnores: ["demos/**"],
    runtimeCaching: [
      {
        urlPattern: ({ request, sameOrigin, url }) =>
          sameOrigin &&
          (request.mode === "navigate" || url.pathname.startsWith("/demos/")),
        handler: "NetworkFirst",
        options: {
          cacheName: "web-sqlite-pages",
          cacheableResponse: { statuses: [200] },
          expiration: { maxEntries: 160 },
        },
      },
    ],
    // Each guide has its own HTML. Unknown URLs should reach the host's 404.
    navigateFallback: null,
  },
};
