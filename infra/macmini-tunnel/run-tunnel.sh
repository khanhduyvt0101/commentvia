#!/bin/bash
# Runs the Mac mini's shared Cloudflare Tunnel (launchd job com.macmini.cloudflared, see install.sh). The run token
# comes from the login Keychain and reaches cloudflared through TUNNEL_TOKEN (never on the command line or in a file).
# Routes (ingress) are managed remotely: infra/macmini-tunnel/setup.ts.
set -euo pipefail

name="${TUNNEL_NAME:-macmini}"
TUNNEL_TOKEN="$(/usr/bin/security find-generic-password -s "cloudflared-tunnel-${name}-token" -w 2>/dev/null || true)"
if [ -z "$TUNNEL_TOKEN" ]; then
	echo "run-tunnel: Keychain item cloudflared-tunnel-${name}-token is missing or the login Keychain is locked" >&2
	exit 78
fi
export TUNNEL_TOKEN
exec "${CLOUDFLARED_BIN:-/opt/homebrew/bin/cloudflared}" tunnel --no-autoupdate --metrics 127.0.0.1:20251 run
