---
description: Enable shared memory for SQLite by setting two response headers on your HTML page. Test the local server and the deployed site.
---

# Deployment and HTTP headers

Your first query works on localhost. After deployment, the same page reports that shared memory is unavailable. What changed? A different server now delivers the page.

## HTTP headers {#headers}

Serve the app over HTTPS or localhost. Set these two headers on the **HTML response** so the browser can isolate the page and enable shared memory.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Choose the server that delivers the HTML at each URL. For a Vite app hosted on Cloudflare, for example, configure Vite locally and Cloudflare for the deployed site.

| Where does the page come from? | Choose your setup                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------ |
| A development server           | [Vite](#vite) · [Angular CLI](#angular) · [Webpack](#webpack) · [Plain HTML](#static-html) |
| An application server          | [Next.js](#nextjs) · [Nuxt](#nuxt) · [Express](#express)                                   |
| A static build                 | [Cloudflare](#cloudflare) · [Nginx](#nginx)                                                |

After you restart the server or redeploy, reload the page and run `window.crossOriginIsolated` in the browser console. Check each URL separately. Look for `true`. If you get `false`, [check the document response](#verify).

::: tip Check external resources
Cross-origin isolation affects popups and third-party resources. Test sign-in, embedded content, fonts and scripts. A resource blocked by `require-corp` may need to be served locally or with the appropriate CORS or CORP policy. See [MDN’s isolation guide](https://developer.mozilla.org/en-US/docs/Web/API/Window/crossOriginIsolated).
:::

## Vite

Add [`server.headers`](https://vite.dev/config/server-options#server-headers) and [`preview.headers`](https://vite.dev/config/preview-options#preview-headers) to your Vite config. Keep your existing plugins and other settings. If you don’t have a config yet, create `vite.config.mjs` next to `package.json`.

<!--@include: ./.vitepress/ViteHeaders.md-->

Restart Vite with `npx vite`. Open the URL it prints and check that `window.crossOriginIsolated` returns `true` in the browser console.

If you preview the build locally with `npx vite preview`, Vite uses `preview.headers`. For deployment, set both headers on the host that serves the built files.

## Angular CLI {#angular}

In `angular.json`, find your app under `projects`. Merge this into `architect.serve.options`, creating `options` if needed.

```json
{
  "headers": {
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp"
  }
}
```

Restart with `npx ng serve`. When you publish the compiled app, set both headers on the host that serves the built files.

## Plain HTML {#static-html}

In a folder containing only the files you want to serve, create a file named `_headers` beside `index.html`.

```text
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
```

With Node.js installed, run this command in the same folder.

```bash
npx wrangler pages dev .
```

Leave the server running and open the localhost URL it prints. The [HTML + CDN example](/frameworks/cdn) uses this setup.

## Webpack

For local development, merge [`devServer.headers`](https://webpack.js.org/configuration/dev-server/#devserverheaders) into `webpack.config.cjs`.

```js
module.exports = {
  devServer: {
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    },
  },
};
```

## Next.js {#nextjs}

Add [`headers()`](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers) to the existing export in `next.config.mjs` or `next.config.ts`.

<!--@include: ./.vitepress/quick-start/NextHeaders.md-->

Restart with `npm run dev`. For a static export, set the headers on the host serving the exported files.

## Nuxt

Add `routeRules` to the existing configuration in `nuxt.config.ts`.

```ts
export default defineNuxtConfig({
  routeRules: {
    "/**": {
      headers: {
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "require-corp",
      },
    },
  },
});
```

Restart with `npm run dev`. If you generate a static site, configure the host that serves the pages too.

## Express

Register this [middleware](https://expressjs.com/en/guide/using-middleware/) on your `app` before routes or middleware that serve HTML.

```js
app.use((req, res, next) => {
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  next();
});
```

## Cloudflare

How you set the headers depends on how Cloudflare serves the page.

- **[Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/headers/)** — Place the [`_headers` file shown above](#static-html) in the root of the published assets. In Vite, save it as `public/_headers` so the build copies it to `dist/_headers`. Check that `_headers` is next to the built `index.html`.
- **Worker-generated HTML** — Set both headers directly on the HTML response in the Worker.

Redeploy and [verify the production URL](#verify).

## Nginx

Add these directives in the `server` or `location` block serving your app. Check [header inheritance](https://nginx.org/en/docs/http/ngx_http_headers_module.html#add_header) if a nested location also sets headers.

```nginx
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Cross-Origin-Embedder-Policy "require-corp" always;
```

Validate your configuration with `nginx -t`, then reload Nginx.

## Verify the response {#verify}

1. Open the **Network** panel in your browser’s developer tools and reload the app.
2. Filter for documents and select the request for your page (`text/html`). If the page redirected, select the final HTML document.
3. Under **Headers → Response Headers**, check [both headers](#headers) and their values. `Cross-Origin-Opener-Policy` should be `same-origin` and `Cross-Origin-Embedder-Policy` should be `require-corp`.

![The HTML document shows Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy in Response Headers.](/response-headers.png)

The selected document here is `getting-started.html`. A script or API request can show different headers.

::: details Check the server from a terminal
Replace the URL with your own. Read the last response if the server redirects.

```bash
curl -sSL -D - -o /dev/null http://localhost:5173/
```

:::

If either header is missing or has the wrong value, correct it on the server that delivers the HTML, restart or redeploy, and reload the page.

Run `window.crossOriginIsolated` in the browser console on that page. If it returns `true`, [run the first query](/getting-started#usage). If it returns `false`, [troubleshoot isolation](/troubleshooting#sharedarraybuffer).
