# packages/util

Shared by every package: zod schemas, origins and pure functions. No I/O, no React.

- `lib/index.ts` (`@commentvia/util`): the product's own code, ported from the old `apps/util`: API/app/website origins
  (`getDefault*BaseUrl`, `isLive`/`isLocal` from `VITE_*`/`COMMENTVIA_LOCAL`/`NODE_ENV`), keyword rules and
  `findMatchingRule` (comment -> DM rule).
- `lib/product.ts`, `lib/hosts.ts`: product identity and deploy hosts, used by the website/app deploy scripts.
- `lib/events.ts`: the event catalogue typing `track` in the website, app and API telemetry seams (kit watch).
- `lib/api.ts`, `lib/plans.ts`, `lib/attribution.ts`: kit template files, unused by CommentVia (`.kit/customizations.md`).
- Check: `bun run typecheck`, `bun test`.

## Essential flows

| Flow | Test |
|---|---|
| A comment containing an enabled rule's keyword picks that rule (case, Unicode normalization, disabled skipped) | `test/keyword.test.ts` |
