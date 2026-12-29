# Deploy the documentation

From a fresh checkout, run `npm ci` and `npm run docs:build`.
The Playground, Quick Start and CDN sample use the published version in `vitepress-docs/package.json`. The package README tracks the release being built. Update the site after the new version is available from npm and the CDN.

The build renders `vitepress-docs/diagrams/*.d2` with D2 v0.11.0 when available.
Commit edited sources and their generated SVGs in `vitepress-docs/public/diagrams`
together. Builds without D2 use those checked-in files.

Use `npm run docs:preview` to try the built site with both response headers.
Run `npm run docs:check` to test demo playback, practice data, navigation, search and the published code examples against the pinned npm package.
Install Chromium with `npx playwright install chromium` or point
`DIANZHI_SYSTEM_CHROMIUM` at a local Chromium executable.

## Live examples

Both `npm run docs:dev` and `npm run docs:build` compile the interactive examples from the article and framework source files. Restart the development server after changing example code. The generated `vitepress-docs/public/demos/` directory is replaced during compilation. Keep hand-written code in `blog/examples/`, `frameworks/examples/`, `public/labs/` and `public/steps/`.

The notes, notebook and Todo apps use the same published package pinned in `vitepress-docs/package.json`. Keep the reader-facing install command unversioned and pin CDN imports to the tested release. Next.js and Nuxt embed the React and Vue components here. Use the separate server-rendered checks below for routing and hydration.

Run `CHECK_REAL_CDN=1 npm run docs:check` to verify navigation, source tabs, readback across all three Field notes versions and the framework operations. After a deployment, check the previous and current builds on the same origin in one dedicated browser profile. Save a distinct Playground row before upgrading and read it back after reloading. The service worker requests pages and demo assets from the network first and can reuse successful responses offline. A previously open tab may still need a reload. Never clear site data as part of this check.

## Additional checks for onboarding changes

From the repository root, run `npx tsx scripts/check-published.ts` to install the latest npm package and run the README in Chromium with both npm and the real CDN import. For the blog and tutorials, `CHECK_REAL_CDN=1 npm run docs:check` uses jsDelivr directly. Run `npx tsx vitepress-docs/scripts/check-chapters.ts` to build and exercise the framework articles against the site pin. These checks require network access. Verify the same release archive with `node scripts/check-ssr-consumers.mjs path/to/package.tgz` for Next.js and Nuxt.

## Cloudflare Workers Static Assets

1. Run `npx wrangler@4.155.0 login` and approve access in your browser.
2. Run `npm run docs:deploy:cloudflare -- --dry-run` to build the docs
   and CDN example and validate the upload locally.
3. Run `npm run docs:deploy:cloudflare` to publish. The shorter
   `npm run docs:deploy` runs the same script.

If Wrangler reports error 100117, an existing DNS record prevents Cloudflare
from attaching the custom domain. Back up the matching record and confirm the
old host can be retired before removing it. Only remove conflicting records for
`web-sqlite-js.wuchuheng.com`. Deploy again immediately. The site may be
unavailable during the switch. Restore the previous record if the switch fails
before the new domain is attached.

Run `curl -I https://web-sqlite-js.wuchuheng.com/` and check for
`Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp`. Open the site in a fresh browser
window and confirm `window.crossOriginIsolated` returns `true` in DevTools.

## GitHub Actions

Create a scoped token using Cloudflare's [Edit Cloudflare Workers template](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/).
Restrict it to the target account and the `wuchuheng.com` zone.
In GitHub, open **Settings → Secrets and variables → Actions** and add
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as repository secrets.

The **Deploy docs to Cloudflare** workflow runs on every push to `main`,
independently of the test workflow. To redeploy manually, select the workflow
in **Actions** and choose **Run workflow** on `main`.

## Self-hosted deployment

Copy `vitepress-docs/.env.example`
to `vitepress-docs/.env` if needed and configure SSH access. Verify
`REMOTE_PATH` points to a dedicated docs directory. The legacy script deletes
existing non-hidden files there before extracting the archive.
Run `npm run docs:deploy:self-hosted`. Configure both isolation headers on
your web server.
