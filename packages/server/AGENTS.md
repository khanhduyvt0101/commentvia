# server (CommentVia API)

Bun HTTP server on Postgres 17 + Drizzle, run on the owner's Mac mini by the LaunchAgent `com.commentvia.api`
(127.0.0.1:41412) and published as `https://api.commentvia.com` by the shared Cloudflare Tunnel `macmini`
(`infra/macmini-tunnel/`). Not a Worker, no Docker (`.kit/customizations.md`).

- `src/app.ts`: every route (`/api/auth/*` better-auth, `/rpc` oRPC, `/health`, `/healthz`, `/meta/*`,
  `/webhooks/instagram*`, `/api/support/chat` support chat config). Paths and response shapes are a contract with Meta, Google and old clients: never rename.
- Tenancy: every oRPC procedure that reads rules, events or connections (`dashboard`, `rules`, `metaConnection`,
  `connections.list`) uses `authed` (`src/orpc.ts`: better-auth session from the request headers, else 401) and
  filters by `user_id`. Rows with `user_id` null (old demo rows) are shown to nobody. `health`/`platformReadiness`
  stay public.
- Instagram connection (Instagram API with Instagram Login, `docs/meta-behaviour.md`): `metaConnection` returns the
  instagram.com authorize URL with a session-bound single-use `state` (`oauth_states`); `/meta/oauth/callback`
  (`src/connections.ts`) exchanges the code for a 60-day token, encrypts it (`src/crypto.ts`, AES-256-GCM), upserts
  `ig_accounts`, subscribes webhooks, then 302s to `<app>/connections?provider=meta[&error=<code>]`. Never put a
  token in a URL, response or log. `src/token-refresh.ts` refreshes tokens expiring in < 10 days (daily, started in
  `src/index.ts`). `/meta/data-deletion` also deletes the named `ig_accounts` row and its events.
- `src/index.ts`: migrations at start (`src/db/migrations.ts`: better-auth migrator, Drizzle `drizzle/`, demo seed), then
  `Bun.serve`. Contract first: zod in `packages/contract`, then the handler in `src/router/`.
- One migration per PR (`bun run db:generate`, runs drizzle-kit under Bun); it must work with the running version. Never run one on production
  without the owner.
- Host files (no secrets): `host/run-api.sh` reads the login Keychain at each start and runs `serve` or `migrate`;
  `host/com.commentvia.api.plist` is the job template. Logs: `~/Library/Logs/commentvia/api.log`. Releases live in
  `~/Library/Application Support/commentvia-api/releases/<sha>@<stamp>` with `current` and `previous` symlinks.
- Secrets (Keychain service names, never in git or files): `commentvia-db-password` (`DATABASE_URL`, Homebrew
  `postgresql@17` on 127.0.0.1:5432, db/role `commentvia`), `commentvia-better-auth-secret`, and optional
  `commentvia-meta-webhook-verify-token`, `commentvia-meta-app-id`/`-secret` (the Instagram Login app id/secret,
  `META_APP_ID`/`META_APP_SECRET`), `commentvia-token-key` (`COMMENTVIA_TOKEN_KEY`, base64 32-byte AES key for the
  stored Instagram tokens; losing it means every user reconnects), `commentvia-facebook-client-id`/`-secret`
  (Facebook sign-in), `commentvia-google-client-id`/`-secret`, and the kit watch pair `watch-ingest-host` + `watch-ingest-key-commentvia`
  (`WATCH_HOST`/`WATCH_KEY`; `src/telemetry.ts` is the only file importing the SDK), and the support chat trio
  `support-desk-url-commentvia`, `support-desk-inbox-id-commentvia`, `support-desk-inbox-secret-commentvia`
  (`LIBREDESK_*`, `src/support-chat.ts`). Missing optional ones only turn that provider off.
- Release: `bun run release:api --dry-run`, then without the flag from a clean `main` on the Mac mini (gate deploy,
  install, migrate, switch, restart, health; a failed local health check switches back by itself). Rollback:
  `bun run release:api --rollback` (swaps `current` and `previous`). Before a release with a new migration:
  `pg_dump -h 127.0.0.1 -U commentvia commentvia > <backup>` (password from the Keychain item).
- Production is invite-only (`src/auth.ts`): other emails get 403; HTTP email sign-up is closed even for the invited
  email (unverified). Owner account: Google, or `host/run-api.sh create-owner` on the Mac mini.
- `/webhooks/instagram/test` exists outside production only.

## Essential flows

| Flow | Test |
|---|---|
| Health: `/health` payload; `/healthz` 200 with the database, 503 without | `test/health.test.ts` |
| Sign-in: email sign-up -> `commentvia.session_token` cookie -> get-session; app-origin CORS; invite-only in production | `test/auth.test.ts` |
| oRPC: the api-client calls `/rpc`; signed out = 401 on user data; user A never sees user B's rules/events; bad input 400 | `test/rpc.test.ts` |
| Support chat: anonymous config, signed-in user token (id/email), own-domain CORS, off outside production | `test/support-chat.test.ts` |
| Meta: webhook verify; Instagram callback stores an encrypted account for the signed-in user (fake Instagram), foreign/reused/unknown state rejected, no token in any answer; signed data deletion removes the account; keyword comment match | `test/meta.test.ts` |
| Tokens: AES-256-GCM round trip, wrong key/tamper rejected; which tokens the daily job refreshes | `test/crypto.test.ts`, `test/token-refresh.test.ts` |

`bun test` starts a throwaway Postgres cluster (`test/support/setup.ts`: Homebrew `postgresql@17`, `PG_BIN`, or
`TEST_DATABASE_URL`). Tests: `.agents/skills/kit-testing/SKILL.md`.
