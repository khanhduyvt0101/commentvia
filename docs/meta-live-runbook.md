# Runbook: live Meta checks (Instagram API with Instagram Login)

Runs the four checks in `docs/meta-behaviour.md` ("Live checks still to run") against the real Graph API. Meta sends
webhooks only to the public callback, so the checks run on production (`https://api.commentvia.com`) with Instagram
Tester accounts while the Meta app is in development mode: no other Instagram account can connect or send webhooks.
Record every result in `docs/meta-behaviour.md` (replace "T0 results") and switch the matching fallback only in a PR.

## Before you start (each item needs the owner where marked)

1. Meta app "CommentVia" exists (use case "Manage messaging & content on Instagram"), Instagram product with
   "API setup with Instagram login", permissions `instagram_business_basic`, `instagram_business_manage_comments`,
   `instagram_business_manage_messages`.
2. Business login settings: OAuth redirect `https://api.commentvia.com/meta/oauth/callback`, deauthorize
   `https://api.commentvia.com/meta/deauthorize`, data deletion `https://api.commentvia.com/meta/data-deletion`.
3. Webhooks: callback `https://api.commentvia.com/webhooks/instagram`, verify token = Keychain
   `commentvia-meta-webhook-verify-token`; fields `comments`, `messages`.
4. Two Instagram Testers accepted: TEST (public professional/creator account, one fresh post) and COMMENTER (any other
   account that never received a DM from TEST).
5. Owner OK, then the Instagram app id/secret go into the Keychain items `run-api.sh` reads
   (`commentvia-meta-app-id`, `commentvia-meta-app-secret`) and the API restarts. Check: unsigned
   `POST /webhooks/instagram` answers 401 (was 503), `GET /webhooks/instagram?hub.mode=subscribe&hub.verify_token=x`
   answers 403.
6. A CommentVia account for TEST's owner on production (invite list or `host/run-api.sh create-owner`).

## Checks

Watch `~/Library/Logs/commentvia/api.log` and the app's Trail during each step. Never paste tokens anywhere.

| # | Do | Pass when | Then |
|---|---|---|---|
| 0 | Sign in to app.commentvia.com as TEST's owner, Connections, "Continue with Instagram", log in as TEST, Allow | Back on `/connections?provider=meta` with no `error=`; card shows @TEST; `ig_accounts` row status `active` | If `error=exchange_failed`, check that the Instagram (not Meta) app id/secret are stored |
| 1 | Before connecting, have COMMENTER comment "LINK" on TEST's post; connect; Onboarding step 3 "scan" (dry run) lists it. Send ONE private reply to it with the Graph API Explorer or `curl` using TEST's token from the dashboard's token generator: `POST https://graph.instagram.com/v24.0/<TEST ig user id>/messages` `{"recipient":{"comment_id":"<id>"},"message":{"text":"test"}}` | 200 with `message_id` = pre-connection comments can be answered | Pass: plan `scan.send`/Rewind; fail: keep "from now on" copy |
| 2 | Create a live rule (keyword LINK) on the post; TEST itself comments "LINK" | Trail shows `own_comment` skip (no send attempted). Then try the manual private reply to TEST's own comment as in 1 | Refused = keep "Test from a second account" copy |
| 3 | COMMENTER comments "LINK" | Trail row `sent`; DM arrives in COMMENTER's Requests/Inbox with the tracked link; public reply under the comment; tap the link -> row `opened` | Fail: read `api.log` (`instagram_error` code) |
| 4 | Interactive elements: from the dashboard's API Integration Helper, send COMMENTER a quick reply in the open 24 h window; tap it | `messaging` webhook arrives (`api.log`) with COMMENTER's IGSID and the payload | Pass: try `GET /<igsid>?fields=is_user_follow_business`; both pass = `COMMENTVIA_TAP_FIRST=on` may be proposed (owner OK, env change) |
| 5 | Next-post rule: arm a next-post rule, then post a new photo as TEST; COMMENTER comments on an OLD post first, then on the new one | Old post not bound (`next_post_bind_fallback` absent); new post bound | Fail: log shows the fallback reason |
| 6 | Instagram app settings > remove CommentVia from TEST (Apps and websites) | `/meta/deauthorize` 200 in `api.log`; card shows Disconnected and the "DMs are paused" alert | — |
| 7 | Meta dashboard data deletion test (or Instagram "Remove and delete data") | `/meta/data-deletion` 200 with `{url, confirmation_code}`; `ig_accounts` row and its events gone | — |

Also note: which secret signs the webhook and `signed_request` (Instagram app secret expected; if 403 with a correct
setup, try the Meta app secret in the env, owner OK), and whether `GET /{media-id}?fields=timestamp` works with
`instagram_business_basic` (check 5).

## Undo

Remove the two Keychain items and restart the API: Instagram features turn off again (webhook 503, connect button
disabled). Testers can be removed in App roles.
