---
description: Configure COOP and COEP response headers for browser SQLite and verify that your page can use SharedArrayBuffer.
---

# Deployment and HTTP headers

Your first query works on localhost. After deployment, the same page reports that shared memory is unavailable. Start with the server that returns your app’s **HTML**. It sends two response headers so the browser can isolate the page and enable shared memory. Putting these headers on a database API or in a client-side `fetch` request leaves the page unchanged.

| Where does the page come from?                 | What to configure                                                          |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| A local React, Vue or plain JavaScript project | The development server, such as [Vite](#vite) or [Webpack](#webpack).      |
| A Node.js server                               | [Next.js](#nextjs) or [Express middleware](#express).                      |
| A static build or exported site                | The production host, such as [Cloudflare](#cloudflare) or [Nginx](#nginx). |

**Check each URL separately.** Open your app and enter `window.crossOriginIsolated` in the browser console. Expect `true`. If it’s `false`, [inspect the document response](#verify).

For a Vite app hosted on Cloudflare, start with [the local settings](#vite). Once the local check passes, [configure the published site](#cloudflare) and repeat the check there.

::: tip Check external resources
Cross-origin isolation affects popups and third-party resources. Test sign-in, embedded content, fonts and scripts. A resource blocked by `require-corp` may need to be served locally or with the appropriate CORS or CORP policy. See [MDN's isolation guide](https://developer.mozilla.org/en-US/docs/Web/API/Window/crossOriginIsolated).
:::

## Vite

Add [`server.headers`](https://vite.dev/config/server-options#server-headers) and [`preview.headers`](https://vite.dev/config/preview-options#preview-headers) to `vite.config.js`. Merge these settings with any existing plugins.

<!--@include: ./.vitepress/ViteHeaders.md-->

Restart the dev server. Check `window.crossOriginIsolated` on its URL. A passing result covers that local page. The browser will check the headers again when you open the deployed app.

## Cloudflare

For [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/headers/), add a file named `_headers` to the root of the published assets. In Vite, put it in `public/_headers` so the build copies it to `dist/_headers`.

```text
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
```

Run your app's build and check that `_headers` is next to the published `index.html`. Redeploy the assets, then [verify the production URL](#verify). If Worker code generates the HTML, set the headers on that response in the Worker.

## Next.js {#nextjs}

For the Next.js server, add [headers](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers) to `next.config.mjs`. For a static export, set them on the host serving the exported files.

<!--@include: ./.vitepress/quick-start/NextHeaders.md-->

Open the database in the browser, for example in a client-side event handler. The server rendering your page has no access to the visitor's OPFS files.

## Nginx

Add these directives in the `server` or `location` block serving your app. Check [header inheritance](https://nginx.org/en/docs/http/ngx_http_headers_module.html#add_header) if a nested location also sets headers.

```nginx
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Cross-Origin-Embedder-Policy "require-corp" always;
```

Validate your configuration with `nginx -t`, then reload Nginx.

## Express

Register this [middleware](https://expressjs.com/en/guide/using-middleware/) on your existing Express `app` before the routes or static middleware that serve HTML.

```js
app.use((req, res, next) => {
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  next();
});
```

## Webpack

For local development, merge [`devServer.headers`](https://webpack.js.org/configuration/dev-server/#devserverheaders) into your Webpack configuration. This example uses `webpack.config.cjs`.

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

## Verify the response {#verify}

1. Open your app and its browser developer tools. Choose **Network** and reload.
2. Filter for documents. If the page redirected, select the final HTML document.
3. Open **Headers → Response Headers**. Look for the two entries starting with `Cross-Origin-` near the bottom of this example.

![Network panel showing the final HTML document with Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy in Response Headers.](/response-headers.png)

Here the selected document is `getting-started.html` and its content type is `text/html`. Select your own app's document. A JavaScript bundle or a request for a font may show different headers.

To check from a terminal, substitute the URL printed by your dev server or use your live URL. Look at the final response after any redirects.

```bash
curl -sSL -D - -o /dev/null http://localhost:5173/
```

Look for both response headers.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Finally, evaluate `window.crossOriginIsolated` in that page's browser console. If it returns `true`, [run the first query](/getting-started#usage). If it returns `false`, [troubleshoot isolation](/troubleshooting#sharedarraybuffer) before changing your SQL.
