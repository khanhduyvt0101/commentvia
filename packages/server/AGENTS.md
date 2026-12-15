# server (CommentVia API)

Bun HTTP server on Postgres 17 + Drizzle, run on the owner's Mac mini by the LaunchAgent `com.commentvia.api`
(127.0.0.1:41412) and published as `https://api.commentvia.com` by the shared Cloudflare Tunnel `macmini`
(`infra/macmini-tunnel/`). Not a Worker, no Docker (`.kit/customizations.md`).

- `src/app.ts`: every route (`/api/auth/*` better-auth, `/rpc` oRPC, `/health`, `/healthz`, `/meta/*` (`oauth/callback`, `data-deletion`, `deauthorize`, `requirements`),
  `/webhooks/instagram*`, `/webhooks/polar`, `/l/:code`, `/api/support/chat` support chat config). Paths and response shapes are a contract with Meta, Google and old clients: never rename.
- Tenancy: every oRPC procedure that reads rules, events or connections (`dashboard`, `rules`, `metaConnection`,
  `connections.list`, and the app's `rule.*`, `trail.*`, `tally.get`, `media.recent`, `scan.run`, `account.get`,
  `plan.get`, `billing.*`) uses `authed` (`src/orpc.ts`: better-auth session from the request headers, else 401) and filters by
  `user_id` (events: `src/db/owned.ts` `ownedEvent`). Rows with `user_id` null (old demo rows) are shown to nobody.
  `health`/`platformReadiness`/`pricing.foundingSeats` stay public (the last one with CORS for the website origin).
- App API (T4, no migration): `src/rule-store.ts` (editor; Free limits as typed errors `rule_limit`/`pro_required`
  from the contract's `appErrors`, thrown via `src/app-errors.ts`), `src/trail-store.ts` (Trail pages, retention
  lock, CSV, Tally), `src/instagram-reads.ts` (post picker + dry-run scan through the injectable `GraphReader`
  reader in `src/graph-client.ts`; tests `setGraphReader(fake)`), `src/entitlements.ts` (month usage from
  `usage_monthly`; `countFoundingSeatsTaken` counts live founding subscriptions), `src/account.ts`. Plans come from
  `src/engine.ts` `loadEntitlements` (its `loadEntitlementInput` reads `src/subscriptions.ts`). No `scan.send` until the live
  check in `docs/meta-behaviour.md`.
- Instagram connection (Instagram API with Instagram Login, `docs/meta-behaviour.md`): `metaConnection` returns the
  instagram.com authorize URL with a session-bound single-use `state` (`oauth_states`); `/meta/oauth/callback`
  (`src/connections.ts`) exchanges the code for a 60-day token, encrypts it (`src/crypto.ts`, AES-256-GCM), upserts
  `ig_accounts`, subscribes webhooks, then 302s to `<app>/connections?provider=meta[&error=<code>]`. Never put a
  token in a URL, response or log. `src/token-refresh.ts` refreshes tokens expiring in < 10 days (daily, started in
  `src/index.ts`). Meta `signed_request` callbacks (`src/meta.ts`, HMAC with `META_APP_SECRET`; no secret 503, bad
  input 400, wrong signature 403): `/meta/data-deletion` deletes the named `ig_accounts` row and its events and answers
  a random `del_<hex>` code; `/meta/deauthorize` marks the row `disconnected` and empties its token.
- Comment engine (migration 0002, design-spec §6.1-6.4): `POST /webhooks/instagram` (`src/webhooks.ts`) checks
  `X-Hub-Signature-256` over the raw body with `META_APP_SECRET` (missing 401, wrong 403, no secret 503) and records
  each comment once (`src/engine.ts`: own comment / `no_match` / `rule_paused` / `duplicate_commenter` skips, next-post
  binding in `src/next-post.ts` by the media's Graph `timestamp`, Free cap via `capDecision` + `usage_monthly`, `held` or a `send_jobs` row). Plan input comes from
  `loadEntitlementInput` (the seam billing extends). `src/worker.ts` (1 s loop from `src/index.ts`, `FOR UPDATE SKIP
  LOCKED`, per-account pacing in `ig_accounts.pacing_state`) sends through `src/graph-client.ts`, the ONE Graph client
  (tests pass a fake); texts in `src/messages.ts`; its fixed texts (default public reply, branding, tap-first, follow
  prompt) come in the app's 10 languages from `src/message-texts.ts`, picked by the rule's `match_options.dmLanguage`
  (written on `rule.create`/`rule.update` from `Accept-Language`, which the api-client fills with `<html lang>`; no
  column), English otherwise. The creator's own texts are never translated. `GET /l/:code` (`src/links.ts`) 302s to the rule link and records
  the open. `src/housekeeping.ts`: nightly expiry of held > 7 days and 90-day purge, `releaseHeld(userId)` for
  upgrades. Inbox Assist tap-first needs env `COMMENTVIA_TAP_FIRST=on` (off until verified, `docs/meta-behaviour.md`).
- Billing (migration 0003 `subscriptions` + `billing_events`): who is Pro = owner > subscription > comp > trial >
  free; `trial_started_at` is written once at the first Instagram connection. `billing.checkout`/`billing.portal`
  (`src/billing.ts`) call Polar via `src/polar.ts` (plain fetch, version + product ids in `src/billing-config.ts`
  by `POLAR_ENV`). `POST /webhooks/polar` (`src/polar-webhook.ts`, Standard Webhooks signature, 5-min window, 503
  without secret, once per `webhook-id`; effects in `src/billing-sync.ts`). Launch comp (owner runs it):
  `DATABASE_URL=... bun scripts/comp-invited.ts [--dry-run] [--owner <email>]`.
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
  (`LIBREDESK_*`, `src/support-chat.ts`), and billing `commentvia-polar-access-token` (`POLAR_ACCESS_TOKEN`) and
  `commentvia-polar-webhook-secret` (`POLAR_WEBHOOK_SECRET`). Missing optional ones only turn that provider off.
- Release: `bun run release:api --dry-run`, then without the flag from a clean `main` on the Mac mini (gate deploy,
  install, migrate, switch, restart, health; a failed local health check switches back by itself). Rollback:
  `bun run release:api --rollback` (swaps `current` and `previous`). Before a release with a new migration:
  `pg_dump -h 127.0.0.1 -U commentvia commentvia > <backup>` (password from the Keychain item).
- Production is invite-only (`src/auth.ts`): other emails get 403; HTTP email sign-up is closed even for the invited
  email (unverified). Owner account: Google, or `host/run-api.sh create-owner` on the Mac mini.
- `/webhooks/instagram/test` exists outside production only and sends nothing (the old `graph.facebook.com`
  `private_replies` path is gone).

## Essential flows

| Flow | Test |
|---|---|
| Health: `/health` payload; `/healthz` 200 with the database, 503 without | `test/health.test.ts` |
| Sign-in: email sign-up -> `commentvia.session_token` cookie -> get-session; app-origin CORS; invite-only in production | `test/auth.test.ts` |
| oRPC: the api-client calls `/rpc`; signed out = 401 on user data; user A never sees user B's rules/events; bad input 400 | `test/rpc.test.ts` |
| Support chat: anonymous config, signed-in user token (id/email), own-domain CORS, off outside production | `test/support-chat.test.ts` |
| Meta: webhook verify; Instagram callback stores an encrypted account for the signed-in user (fake Instagram), foreign/reused/unknown state rejected, no token in any answer; signed data deletion removes the account (random code), deauthorize disconnects it, 503/400/403 on bad callbacks, no Facebook-key fallback, demo route sends nothing | `test/meta.test.ts` |
| Webhook: signature reject/accept, comment recorded once, own/no-match skips, Free cap send/forgiven/hold, next-post binding by media publish time (fake Graph) + heuristic fallback | `test/webhooks.test.ts` |
| Send queue: private + public reply with the fake Graph client, fixed texts in the rule's language (`test/message-texts.test.ts`), pacing on a fake clock, auth/rate-limit errors, held release/expiry, `/l/:code`, Inbox Assist | `test/worker.test.ts` |
| App rules: A never reads/changes B's rules; validation; Free 3 live rules = `rule_limit`; Pro-only fields = `pro_required` | `test/app-rules.test.ts` |
| Trail/Tally: isolation, cursor pages, `no_match` hidden, Free rows > 7 days locked without content, CSV Pro only, no delta without a previous period | `test/app-trail.test.ts` |
| Post picker + scan (fake Graph client, typed Instagram errors), account/plan entitlements, public founding seats + website CORS | `test/app-instagram.test.ts` |
| Tokens: AES-256-GCM round trip, wrong key/tamper rejected; which tokens the daily job refreshes | `test/crypto.test.ts`, `test/token-refresh.test.ts` |
| Billing: Polar webhook signature/stale/replay, cancel keeps Pro to period end, renewals, checkout + typed errors, founding cap, held released on activation | `test/billing.test.ts` |
| Who is Pro via `account.get`, trial start frozen across reconnects, launch comp script | `test/billing-accounts.test.ts` |

`bun test` starts a throwaway Postgres cluster (`test/support/setup.ts`: Homebrew `postgresql@17`, `PG_BIN`, or
`TEST_DATABASE_URL`). Tests: `.agents/skills/kit-testing/SKILL.md`.
