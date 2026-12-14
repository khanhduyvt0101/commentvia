# website (commentvia.com)

The marketing site: a Vite + React static build (`src/app.tsx`) plus `scripts/generate-seo.ts`, which writes one page per
locale and page (`/<lang>/`, `/<lang>/privacy/`, `/<lang>/terms/`, `/<lang>/data-deletion/`), `robots.txt` and
`sitemap.xml` into `dist/`. Served by Worker `commentvia-web` (apex + www): assets first, `workers/app.ts` for `/healthz`
and the 308 trailing-slash redirect. `public/404.html` and `public/_headers` match the old Pages site.

- URLs, canonical/hreflang tags and the privacy/terms/data-deletion pages are referenced by Meta and Google reviews:
  never move them.
- Scripts here deploy both Workers (website + app): `bun run preview <slot> [--workers-dev khanhduyvt0101]`,
  `bun run deploy:production [--dry-run]`, `bun run smoke production|<slot>`. The API is not deployed from here.
- Support chat (kit `@kit/support-chat`): anonymous `<SupportChat early="external">` in `src/main.tsx`, launcher file
  from Vite `supportChatEarly()`; the app passes the signed-in user (`packages/client/app/components/support-chat.tsx`).
  `public/_headers` must keep the desk in Permissions-Policy (gate step `support-chat:csp`).
- Telemetry: kit watch only (`src/telemetry.ts`, app `app/lib/telemetry.ts`). A production deploy bakes the watch host
  and key from the login Keychain (`watch-ingest-host`, `watch-ingest-key-commentvia`) and stops without them. No
  third-party analytics; Cloudflare Web Analytics (zone RUM) is off and must stay off.

## Essential flows

| Flow | Test |
|---|---|
| Worker health (`/healthz` names the release), previews noindex, 308 trailing slash | `test/worker.test.ts` |
