# client (CommentVia app)

The signed-in app on `https://app.commentvia.com`: React Router 8 in SPA mode (`ssr: false`), Tailwind 4 + shadcn,
TanStack Query, better-auth-ui, i18next (10 locales in `app/locales`, `bun run i18n:prepare` at the root). Static files
in `build/client`, served by the assets-only Worker `commentvia-app` (wrangler.jsonc, SPA fallback, `public/_headers`).

- Calls the API only through `@commentvia/api-client` (oRPC `/rpc` + better-auth, cookie credentials).
- Production builds bake the production origins (`VITE_*`, see `packages/website/scripts/lib/build-env.ts`); the root
  `bun run verify:build:prod` refuses a bundle with a localhost origin.
- Deploys with the website: `bun run preview <slot>` / `bun run deploy:production` in `packages/website`.

## Essential flows

| Flow | Test |
|---|---|
| API wire: procedures go to `<api>/rpc` with credentials; auth page URLs | `test/api.test.ts` |
