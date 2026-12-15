# Meta behaviour (Instagram API with Instagram Login)

What CommentVia relies on from Meta, what was verified live, and which safe defaults stay on until it is.
Code: `packages/server/src/instagram.ts` (OAuth + Graph calls), `src/connections.ts` (callback, storage),
`src/token-refresh.ts` (daily refresh). Tests use a fake Instagram (`test/meta.test.ts`), never live HTTP.

## T0 results (2026-12-15): not run live

The live checks could not run: the owner's Meta developer account has no CommentVia app (its only app,
"Orchestero", is a different product), so there is no Instagram app id/secret and no test account, and the Keychain
has no Meta app keys (only `commentvia-meta-webhook-verify-token`). The engine is built against Meta's documented
Instagram Login API; every behaviour below that was not verified keeps its safe fallback on by default.

## Live checks still to run (once a CommentVia Meta app + a test professional account exist)

Step-by-step: `docs/meta-live-runbook.md`.

Run against the real Graph API with Instagram Tester accounts (Meta app in development mode; webhooks reach only the
public production callback), then update this file:

1. **Private reply to a comment made before the account connected** (< 7 days old): accepted or refused? Decides
   onboarding step 3 (missed-comment scan) and Rewind.
2. **Private reply to the account's own comment**: accepted or refused? Confirms the "test it from a second account"
   copy.
3. **Interactive elements in a private reply**: which ones Instagram Login allows today (quick replies, button
   template), and that a tap arrives as a `messaging` webhook carrying the commenter's IGSID.
4. **`is_user_follow_business`** on that IGSID after the tap (needed for followers-only rules and Inbox Assist).

Also to confirm by hand: the App Review / Advanced Access status of `instagram_business_manage_comments` and
`instagram_business_manage_messages` (Meta dashboard), which app secret signs webhooks and the data-deletion
`signed_request` for an Instagram Login app, and which user id the data-deletion callback sends (the code matches
both the professional account id `user_id` and the app-scoped `id` from `/me`).

## Fallbacks active by default

| Spec item | Default until verified | Switch on when |
|---|---|---|
| Onboarding step 3, missed-comment scan (design-spec §5.1) | Dry-run count only, with "from now on" copy; nothing is sent to past comments | Check 1 passes |
| Inbox Assist "Ask them to tap first" (design-spec §6.4) | Off: the private reply carries the link directly | Checks 3 and 4 pass |
| Self-test copy | "Test from a second account" | Check 2 confirms own comments are refused |

Inbox Assist tap-first is behind env `COMMENTVIA_TAP_FIRST=on` (plus the rule's `inbox_assist` and a Pro/trial plan);
without it the private reply carries the tracked link directly.

## Connection flow (as built in T1)

1. The signed-in app calls oRPC `metaConnection`: the API stores a single-use `state` (sha256 only, 10 min, bound
   to the better-auth session and user, table `oauth_states`) and returns
   `https://www.instagram.com/oauth/authorize?client_id&redirect_uri&response_type=code&scope=instagram_business_basic,instagram_business_manage_comments,instagram_business_manage_messages&state`.
2. `GET /meta/oauth/callback` checks the session cookie and consumes the state (wrong user, other session, expired,
   reused = `error=invalid_state`), then: `POST api.instagram.com/oauth/access_token` (short token) ->
   `GET graph.instagram.com/access_token?grant_type=ig_exchange_token` (60-day token) -> `GET /me?fields=user_id,username,id`
   -> `POST /me/subscribed_apps?subscribed_fields=comments,messages` -> upsert `ig_accounts` with the token
   AES-256-GCM encrypted (`COMMENTVIA_TOKEN_KEY`).
3. Redirect to `<app>/connections?provider=meta`, plus `&error=<code>` on failure (`not_configured`, `denied`,
   `invalid_request`, `signed_out`, `invalid_state`, `account_in_use`, `exchange_failed`, `subscribe_failed`).
   No token or secret ever appears in a URL, a response body or a log line.
4. Daily job: tokens expiring in < 10 days are refreshed (`refresh_access_token`); expired or rejected ones mark the
   account `needs_reconnect`.

`META_APP_ID` / `META_APP_SECRET` hold the **Instagram** app id and secret (Meta app > Instagram > API setup with
Instagram login). Facebook sign-in uses its own `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET`; neither pair falls
back to the other. Without the
Instagram pair and a valid token key the connection reports `configured: false` and the app's button stays disabled.

## Meta callbacks (App Review item 8, 15)

Both take Meta's `signed_request` (form or JSON), HMAC-SHA256 over the payload with `META_APP_SECRET`; no secret =
503, not a POST / missing / malformed / no `user_id` / other algorithm = 400, wrong signature = 403. The user id may be
the professional `user_id` or the app-scoped id from `/me`; both are matched.

- `POST /meta/data-deletion`: deletes the `ig_accounts` row (token included) and its events, unlinks rules, answers
  `{ url, confirmation_code }` with a random `del_<32 hex>` code (status page `/en/data-deletion?code=`).
- `POST /meta/deauthorize` (dashboard: Business login settings > Deauthorize callback URL
  `https://api.commentvia.com/meta/deauthorize`): marks the row `disconnected` and empties its token; rules and the
  Delivery Trail stay; a reconnect writes a new token.

## Comment engine (as built in T3)

Code: `src/webhooks.ts`, `src/engine.ts`, `src/worker.ts`, `src/graph-client.ts` (the only Graph client the worker
uses; tests pass a fake). Unverified assumptions, each with its safe choice:

- **Webhook signature**: `X-Hub-Signature-256` is assumed to be signed with the Instagram app secret
  (`META_APP_SECRET`). No secret = 503; unsigned or wrongly signed = 401/403; nothing is processed. If Meta signs with
  the parent Meta app secret instead, only that env value changes.
- **Comment timestamp**: the `comments` change carries no creation time, so `entry.time` (epoch seconds) is used,
  else the receive time. It drives the 7-day private-reply window and held expiry.
- **Own comments** (including our own public replies, which come back as `comments` webhooks): `from.id` equal to the
  account's `ig_user_id` is skipped as `own_comment`.
- **Next-post rules** (`src/next-post.ts`): the webhook has no media timestamp, so on a comment on a media no rule
  is bound to, a live `next_post` rule asks Graph `GET /{media-id}?fields=timestamp` (through the injectable
  `GraphReader`, 3 s timeout, cached per media id) and binds only when the media was published at or after `armed_at`
  (else `created_at`). When the time is unknown (no token key, Graph error, timeout, no `timestamp` field) it falls back
  to the old heuristic: the first media that gets a comment after arming and that this account never had a recorded
  comment on before; the API log gets a `next_post_bind_fallback` line with the reason (step + status, never the
  token). Unverified live: that `timestamp` is readable with `instagram_business_basic` on the account's own media.
- **Private reply**: `POST graph.instagram.com/{v}/{ig-user-id}/messages` with `recipient.comment_id`, bearer token;
  the response `message_id` is stored as `dm_message_id`. Public reply: `POST /{comment-id}/replies` with `message`.
- **Taps**: the tap-first button is a quick reply (payload `cv_link:<reply event id>`); its webhook is read from
  `messaging[].message.quick_reply.payload` or `messaging[].postback.payload`, the sender IGSID becomes the link
  message recipient (`recipient.id`). Follow check: `GET /{igsid}?fields=is_user_follow_business`; an error or a
  missing value sends the link anyway and records `follow_check_unknown`.
- **Errors**: HTTP 429 or a 4xx with Graph code 4/17/32/613 = rate limit (back off 1, 2, 4 ... 30 min, retried until
  the 7-day window ends); code 190 / `OAuthException` / HTTP 401 = the account becomes `needs_reconnect` and the
  event `failed: connection_expired`; anything else fails as `instagram_error` after 3 attempts.
- **Pacing**: 600 DMs per account per rolling hour (token bucket, `@commentvia/util` pacing), below Meta's documented
  ~750/hour for private replies. Public replies are not paced separately (one per sent DM).
