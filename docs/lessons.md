# Lessons

One imperative line per lesson, with its reason. Replace stale lines; at most 60 lines.
Rules: `kit/core/docs/standards/working-style.md` 21-25.

- Turn file URLs into paths with `fileURLToPath`, never `URL.pathname`: the production release lives under
  "Application Support" and `pathname` keeps `%20`, so Drizzle could not find its migrations.
- Auth pages navigate once, after the awaited sign-in call (`app/components/auth-forms.tsx`), never from an effect
  that re-runs on render: better-auth-ui's post-sign-in effect restarted the dashboard loader on every transition (a
  request loop that ended in "Failed to fetch" on real network latency; invisible on localhost and in dev mode).
- Local API checks: run the dev API on its own `PORT` (not 41412) with `APP_ORIGIN`/`API_ORIGIN` set: production
  listens on 127.0.0.1:41412 on the same Mac, and a dev server on `*:41412` shadows it for `localhost`.
- Keep `resolve.dedupe: ["react", "react-dom"]` in both Vite configs: `kit/core/support-chat` installs its own
  dev copy of react, a second React in the bundle makes every hook throw and the page renders blank, and the HTTP
  smoke still passes (look at the live page in a browser after a web deploy).
- Keep new <head> tags in `packages/website/scripts/generate-seo.ts` `preservedHeadAssets`: it rewrites every page's
  <head> and drops any tag it does not list (the support chat early script vanished from the built pages).
- After a DNS change, test the public host with `curl --resolve <host>:443:<edge ip>`: this Mac's resolver keeps the
  old record for its TTL (300 s here) and the local browser does too.
- Run drizzle-kit under Bun (`bun --bun drizzle-kit`, as `db:generate` does): under Node, `src/root-env.ts`'s
  `import.meta.dirname` is undefined and generate fails with "paths[0] argument must be of type string".
