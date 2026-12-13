# packages/util

Shared by every package: zod schemas, origins and pure functions. No I/O, no React.

- `lib/index.ts` (`@commentvia/util`): the product's own code, ported from the old `apps/util`: API/app/website origins
  (`getDefault*BaseUrl`, `isLive`/`isLocal` from `VITE_*`/`COMMENTVIA_LOCAL`/`NODE_ENV`), keyword rules and
  `findMatchingRule` (comment -> DM rule).
- `lib/product.ts`, `lib/hosts.ts`: product identity and deploy hosts, used by the website/app deploy scripts.
- `lib/api.ts`, `lib/plans.ts`, `lib/events.ts`, `lib/attribution.ts`: kit template files, unused by CommentVia
  (`.kit/customizations.md`); `lib/events.ts` is still where an event goes first if telemetry is turned on.
- Check: `bun run typecheck`, `bun test`.

## Essential flows

| Flow | Test |
|---|---|
| A comment containing an enabled rule's keyword picks that rule (case, Unicode normalization, disabled skipped) | `test/keyword.test.ts` |
