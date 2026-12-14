#!/bin/bash
# Starts the CommentVia API on the Mac mini (launchd job com.commentvia.api, see com.commentvia.api.plist).
#   run-api.sh [serve|migrate|create-owner] [release dir]
# The release dir defaults to "$COMMENTVIA_HOME/current" (a symlink into releases/<git sha>, set by
# `bun run release:api`). Secrets come from the signed-in user's login Keychain at every start, so none are in the
# job file, the repo or an env file. Third-party credentials that are not in the Keychain stay unset: the API runs
# without Google/Facebook sign-in and without Meta sending until the owner adds them (packages/server/AGENTS.md).
set -euo pipefail

mode="${1:-serve}"
home="${COMMENTVIA_HOME:-$HOME/Library/Application Support/commentvia-api}"
release_dir="${2:-$home/current}"
bun="${BUN_BIN:-$HOME/.bun/bin/bun}"

secret() { /usr/bin/security find-generic-password -s "$1" -w 2>/dev/null || true; }
required() {
	local value
	value="$(secret "$1")"
	if [ -z "$value" ]; then
		echo "run-api: Keychain item $1 is missing or the login Keychain is locked" >&2
		exit 78
	fi
	printf '%s' "$value"
}
optional() {
	local value
	value="$(secret "$2")"
	if [ -n "$value" ]; then export "$1=$value"; fi
}

db_password="$(required commentvia-db-password)"
export DATABASE_URL="postgres://commentvia:${db_password}@127.0.0.1:${COMMENTVIA_DB_PORT:-5432}/commentvia"
unset db_password
BETTER_AUTH_SECRET="$(required commentvia-better-auth-secret)"
export BETTER_AUTH_SECRET
optional META_WEBHOOK_VERIFY_TOKEN commentvia-meta-webhook-verify-token
# Instagram API with Instagram Login (per-user connections): the Instagram app id/secret plus the AES-256-GCM key
# that encrypts each user's token at rest. Without all three the Instagram connection stays off. The old single
# page access token is not read here: one shared token must never send for anyone.
optional META_APP_ID commentvia-meta-app-id
optional META_APP_SECRET commentvia-meta-app-secret
optional COMMENTVIA_TOKEN_KEY commentvia-token-key
# Facebook sign-in has its own app keys (no fallback to the Instagram app).
optional FACEBOOK_CLIENT_ID commentvia-facebook-client-id
optional FACEBOOK_CLIENT_SECRET commentvia-facebook-client-secret
optional GOOGLE_CLIENT_ID commentvia-google-client-id
optional GOOGLE_CLIENT_SECRET commentvia-google-client-secret
# Kit watch (self-hosted errors and events): the ingest base URL and this product's write-only ingest key. Without
# either one, telemetry stays off (src/telemetry.ts).
optional WATCH_HOST watch-ingest-host
optional WATCH_KEY watch-ingest-key-commentvia
# Support chat (kit support desk): desk URL, this product's inbox id and its server-only inbox secret (signs the
# signed-in user's chat token). Without URL or inbox the chat route answers `{ config: null }`; without the secret
# everyone chats anonymously (src/support-chat.ts).
optional LIBREDESK_URL support-desk-url-commentvia
optional LIBREDESK_INBOX_ID support-desk-inbox-id-commentvia
optional LIBREDESK_INBOX_SECRET support-desk-inbox-secret-commentvia
# Billing (Polar, production org): the org access token (checkout + customer portal) and the webhook signing secret
# of the /webhooks/polar endpoint. Without the token checkout answers `billing_unavailable`; without the secret the
# webhook answers 503 (src/polar.ts, src/polar-webhook.ts). Product ids are not secret (src/billing-config.ts).
optional POLAR_ACCESS_TOKEN commentvia-polar-access-token
optional POLAR_WEBHOOK_SECRET commentvia-polar-webhook-secret

export NODE_ENV=production APP_ENV="${APP_ENV:-production}"
export HOST="${HOST:-127.0.0.1}" PORT="${PORT:-41412}"
# Release dirs are named <git sha>@<stamp>; /healthz reports the sha.
release_name="$(basename "$(cd "$release_dir" && pwd -P)")"
export APP_RELEASE="${release_name%%@*}"

cd "$release_dir/packages/server"
case "$mode" in
serve) exec "$bun" src/index.ts ;;
migrate) exec "$bun" src/migrate.ts ;;
create-owner)
	# Production email sign-up over HTTP is closed (src/auth.ts); the owner's password account is made here.
	read -r -p "Invited email: " owner_email
	read -r -p "Name: " owner_name
	read -r -s -p "Password: " owner_password
	echo >&2
	printf '%s\n%s\n%s\n' "$owner_email" "$owner_name" "$owner_password" | "$bun" src/create-owner.ts
	;;
*)
	echo "usage: run-api.sh [serve|migrate|create-owner] [release dir]" >&2
	exit 64
	;;
esac
