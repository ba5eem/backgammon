# Matchroom Web

The product site and browser game live in this directory. The iOS project stays at the repository root. The web adapter imports the existing TypeScript rules, move trees, match and cube scoring, progression, journals, validated career storage, fitted profiles, and portrait geometry directly. Next uses Webpack to replace the native engine module with a worker bridge. iOS keeps its existing TurboModule. No web account, database server, analytics script, or API credentials are needed.

## Run locally

Use Node 22 or newer.

```sh
cd web
npm ci
npm run dev
```

Open http://localhost:3000. The service worker intentionally needs a production build. For a production preview after source changes, stop the preview, run `npm run build`, and start it again with `npm start`. A browser refresh only reloads the build being served.

```sh
npm run build
npm start
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

Use `npx playwright install chromium` to provision the browser when it is unavailable. An installed Chromium can be used by setting `CHROMIUM_PATH`.

Regenerate the web opponent portraits from the shared illustration data with
`npx tsx scripts/render-portraits.ts`. Pass opponent IDs to regenerate only those portraits.

## Production

For Azure Static Web Apps, follow the [GitHub Actions deployment walkthrough](AZURE.md). The standalone Docker option is described below.

Set `NEXT_PUBLIC_SITE_URL` **at build time** to the actual HTTPS origin. It supplies production canonical, sitemap and social metadata. The optional variable can also be set in `web/.env.local` for local checks. The standalone server needs no application secrets. Node listens on port 3000. `GET /api/health` serves readiness.

On a standard DigitalOcean Linux host with Docker Engine installed, clone the repository and build from its root.

```sh
docker build -f web/Dockerfile --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain.example -t matchroom-web:release-1 .
docker run -d --restart unless-stopped --name matchroom-web -p 127.0.0.1:3000:3000 matchroom-web:release-1
```

Point the domain to the server and place a TLS reverse proxy in front of port 3000. For Caddy, a site block can use:

```caddy
your-domain.example {
  encode zstd gzip
  reverse_proxy 127.0.0.1:3000
}
```

Allow connections on ports 80 and 443 and keep port 3000 private. The proxy should preserve the origin and forward the original host and protocol. HTTPS is required for browser service workers except on loopback. Verify `curl -f https://your-domain.example/api/health`. The container needs no save volume. Career data lives in each browser profile's IndexedDB and stays after server updates. Browser/site data deletion also removes local saves. Export a backup before clearing storage.

Build a new image tag for each release. Retain the prior tag, stop and remove the previous container, and start the new tag with the same name and loopback port. To roll back, repeat with the prior tag. Verify health and a fresh browser visit. Service worker updates finish downloading before activation and wait for old controlled pages to close. A working installation keeps its matching play shell and assets together while a new release waits.

The production CSP restricts network and runtime assets to this origin, blocks framing and plug-ins, and permits the inline scripts and styles required by this static Next build and the UI. It also allows WebAssembly compilation. A nonce-based policy would require changing the rendering and cache strategy.

## Shared code boundaries

The root React Native tooling excludes the web workspace. The game state and saved action formats are used as-is on both platforms. New platform code belongs in `web/` unless it is reusable on both versions. Native and web client storage remain separate unless the player uses a compatible backup.

## Validation

See [the implementation and validation report](VALIDATION.md) for browser checks, metrics and platform coverage. To repeat browser verification with WebKit:

```sh
npx playwright install webkit
MATCHROOM_BROWSER=webkit npm run test:e2e
```

Playwright starts the production build on port 3100. The native platform installation prompts require physical-device checks. [Next.js deployment documentation](https://nextjs.org/docs/app/getting-started/deploying)

## App Store listing

The iPhone section can ship without an App Store listing. Set `NEXT_PUBLIC_APP_STORE_URL` to the confirmed Apple listing at build time to show the download link. For Docker, pass it as a second `--build-arg`. The Portfolio and résumé link points directly to `https://baseem.dev`.
