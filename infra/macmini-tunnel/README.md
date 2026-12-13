# macmini-tunnel

The Mac mini's one Cloudflare Tunnel (`macmini`, remotely managed, account pinned in `setup.ts`). Every service this
machine publishes is a route of this tunnel; today: `api.commentvia.com -> http://127.0.0.1:41412`.

- `bun infra/macmini-tunnel/setup.ts --route <host>=<http://127.0.0.1:port> [--backup <dir>]`: create the tunnel when
  missing, store its run token in Keychain `cloudflared-tunnel-macmini-token`, upsert the route, point the hostname at
  the tunnel (proxied CNAME; the records it replaces are saved to `--backup`). `--check` reports drift only.
- `infra/macmini-tunnel/install.sh [install|--check|uninstall]`: LaunchAgent `com.macmini.cloudflared`
  (`run-tunnel.sh` passes the token as `TUNNEL_TOKEN`; metrics/ready on 127.0.0.1:20251). Logs:
  `~/Library/Logs/macmini-tunnel/cloudflared.log`.
- Other services add their route with `setup.ts`; nothing here restarts for a new route.
