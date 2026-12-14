# Lessons

One imperative line per lesson, with its reason. Replace stale lines; at most 60 lines.
Rules: `kit/core/docs/standards/working-style.md` 21-25.

- Turn file URLs into paths with `fileURLToPath`, never `URL.pathname`: the production release lives under
  "Application Support" and `pathname` keeps `%20`, so Drizzle could not find its migrations.
- Pass better-auth-ui's `AuthUIProvider` a stable, navigate-once `navigate`/`replace` (`app/routes/auth.tsx`): its
  post-sign-in effect re-runs on every render and transition, and each run restarted the dashboard loader (a request
  loop that ended in "Failed to fetch" on real network latency; invisible on localhost and in dev mode).
- Keep `resolve.dedupe: ["react", "react-dom"]` in both Vite configs: `kit/core/support-chat` installs its own
  dev copy of react, a second React in the bundle makes every hook throw and the page renders blank, and the HTTP
  smoke still passes (look at the live page in a browser after a web deploy).
- Keep new <head> tags in `packages/website/scripts/generate-seo.ts` `preservedHeadAssets`: it rewrites every page's
  <head> and drops any tag it does not list (the support chat early script vanished from the built pages).
- After a DNS change, test the public host with `curl --resolve <host>:443:<edge ip>`: this Mac's resolver keeps the
  old record for its TTL (300 s here) and the local browser does too.
- Run drizzle-kit under Bun (`bun --bun drizzle-kit`, as `db:generate` does): under Node, `src/root-env.ts`'s
  `import.meta.dirname` is undefined and generate fails with "paths[0] argument must be of type string".
