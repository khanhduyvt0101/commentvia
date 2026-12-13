#!/bin/bash
# Installs the Mac mini's shared Cloudflare Tunnel as a LaunchAgent of the signed-in user (kit installer verbs):
#   install.sh [install]   copy run-tunnel.sh, render the plist, load or restart the job only when something changed
#   install.sh --check     change nothing; exit 0 healthy, 1 drift/unhealthy, 3 not installed
#   install.sh uninstall   stop the job and remove what install wrote (the Keychain token stays)
# Run setup.ts first (tunnel, token, routes, DNS). Logs: ~/Library/Logs/macmini-tunnel/cloudflared.log.
set -euo pipefail

label=com.macmini.cloudflared
here="$(cd "$(dirname "$0")" && pwd)"
app="$HOME/Library/Application Support/macmini-tunnel"
plist="$HOME/Library/LaunchAgents/$label.plist"
target="gui/$(id -u)/$label"
rendered="$(sed "s#{{HOME}}#$HOME#g" "$here/$label.plist")"

healthy() { curl -fsS --max-time 3 http://127.0.0.1:20251/ready >/dev/null 2>&1; }

case "${1:-install}" in
install)
	mkdir -p "$app" "$HOME/Library/Logs/macmini-tunnel"
	changed=0
	if ! cmp -s "$here/run-tunnel.sh" "$app/run-tunnel.sh"; then
		cp "$here/run-tunnel.sh" "$app/run-tunnel.sh"
		chmod 755 "$app/run-tunnel.sh"
		changed=1
	fi
	if [ ! -f "$plist" ] || [ "$(cat "$plist")" != "$rendered" ]; then
		printf '%s\n' "$rendered" >"$plist"
		changed=1
		launchctl bootout "$target" 2>/dev/null || true
	fi
	if ! launchctl print "$target" >/dev/null 2>&1; then
		for _ in 1 2 3 4 5; do launchctl bootstrap "gui/$(id -u)" "$plist" 2>/dev/null && break || sleep 1; done
		launchctl enable "$target"
	elif [ "$changed" = 1 ]; then
		launchctl kickstart -k "$target"
	else
		echo "$label: no change"
	fi
	for _ in $(seq 1 20); do healthy && { echo "$label: healthy"; exit 0; } || sleep 1; done
	echo "$label: not ready, read ~/Library/Logs/macmini-tunnel/cloudflared.log" >&2
	exit 1
	;;
--check)
	[ -f "$plist" ] || { echo "$label: not installed"; exit 3; }
	status=0
	[ "$(cat "$plist")" = "$rendered" ] || { echo "file $plist: differs"; status=1; }
	cmp -s "$here/run-tunnel.sh" "$app/run-tunnel.sh" || { echo "file $app/run-tunnel.sh: differs"; status=1; }
	launchctl print "$target" >/dev/null 2>&1 || { echo "job $label: not loaded"; status=1; }
	healthy || { echo "cloudflared: not ready"; status=1; }
	[ "$status" = 0 ] && echo "$label: no drift"
	exit "$status"
	;;
uninstall)
	launchctl bootout "$target" 2>/dev/null || true
	rm -f "$plist" "$app/run-tunnel.sh"
	echo "$label: removed (Keychain item cloudflared-tunnel-<name>-token kept)"
	;;
*)
	echo "usage: install.sh [install|--check|uninstall]" >&2
	exit 2
	;;
esac
