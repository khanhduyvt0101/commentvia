# server (CommentVia API)

Bun HTTP server on Postgres 17 + Drizzle, shipped as the linux/arm64 Docker image `ghcr.io/khanhduyvt0101/commentvia-api`
and run by Dokploy on the VPS (`https://api.commentvia.com`). Not a Worker (`.kit/customizations.md`).

- `src/app.ts`: every route (`/api/auth/*` better-auth, `/rpc` oRPC, `/health`, `/healthz`, `/meta/*`,
  `/webhooks/instagram*`). Paths and response shapes are a contract with Meta, Google and old clients: never rename.
- `src/index.ts`: migrations at start (`src/db/migrations.ts`: better-auth migrator, Drizzle `drizzle/`, demo seed), then
  `Bun.serve`. Contract first: zod in `packages/contract`, then the handler in `src/router/`.
- One migration per PR (`bun run db:generate`); it must work with the running version. Never run one on production
  without the owner.
- Secrets (env on Dokploy, never in git): `DATABASE_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_*`,
  `FACEBOOK_CLIENT_*`/`META_APP_*`, `META_PAGE_ACCESS_TOKEN`, `META_WEBHOOK_VERIFY_TOKEN`.
- Release: `bun run release:api --dry-run`, then without the flag from a clean main (Docker + GHCR login,
  `DOKPLOY_API_KEY`, `COMMENTVIA_API_DOKPLOY_APP_ID`). Rollback: redeploy the previous image tag in Dokploy.

## Essential flows

| Flow | Test |
|---|---|
| Health: `/health` payload; `/healthz` 200 with the database, 503 without | `test/health.test.ts` |
| Sign-in: email sign-up -> `commentvia.session_token` cookie -> get-session; app-origin CORS; invite-only in production | `test/auth.test.ts` |
| oRPC: the api-client calls `/rpc` (health, dashboard, rules, readiness callback URLs); bad input 400 | `test/rpc.test.ts` |
| Meta: webhook verify, OAuth callback redirect, signed data deletion, keyword comment match | `test/meta.test.ts` |

`bun test` starts a throwaway Postgres cluster (`test/support/setup.ts`: Homebrew `postgresql@17`, `PG_BIN`, or
`TEST_DATABASE_URL`). Tests: `.agents/skills/kit-testing/SKILL.md`.
