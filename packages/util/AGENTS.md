# packages/util

Shared by every package: zod schemas, origins and pure functions. No I/O, no React.

- `lib/index.ts` (`@commentvia/util`): the product's own code, ported from the old `apps/util`: API/app/website origins
  (`getDefault*BaseUrl`, `isLive`/`isLocal` from `VITE_*`/`COMMENTVIA_LOCAL`/`NODE_ENV`), keyword rules and
  `findMatchingRule` (comment -> DM rule, via `matchComment`). It also re-exports the modules below.
- `lib/match.ts`: `matchComment` forgiving keywords (design-spec §6.3): exact/plural, accent (only diacritic-free
  keywords), one typo (Latin >= 5 letters), CJK/Thai substring; offsets index the original comment for highlights.
- `lib/plans.ts`: the real plan catalogue and `limits` per tier (`null` = unlimited); website, app and server read it.
- `lib/entitlements.ts`: `entitlementsFor` (owner > subscription > comp > trial > free), `capDecision` (Free cap,
  one forgiven month), `heldOutcome` (7-day window). `lib/pacing.ts`: token bucket, never above `perHour` in any hour.
- `lib/design-tokens.ts`: colour + motion tokens (design-spec §2.1/2.4); add a text pair to `textPairs` when you use
  a new text/background combination. `lib/keyword-share.ts`: Keyword Checker URL-hash state.
- `lib/product.ts`, `lib/hosts.ts`: product identity and deploy hosts, used by the website/app deploy scripts.
- `lib/events.ts`: the event catalogue typing `track` in the website, app and API telemetry seams (kit watch).
- `lib/api.ts`, `lib/attribution.ts`: kit template files, unused by CommentVia (`.kit/customizations.md`).
- Check: `bun run typecheck`, `bun test`.

## Essential flows

| Flow | Test |
|---|---|
| A comment containing an enabled rule's keyword picks that rule (case, Unicode normalization, disabled skipped, forgiving matching) | `test/keyword.test.ts` |
| Pro access (trial, comp, owner, cancelled until period end), Free cap with one forgiven month, 7-day held window | `test/entitlements.test.ts` |
| Sending never exceeds the hourly pace in any rolling hour; queue ETA | `test/pacing.test.ts` |
| Every design-token text pair is WCAG AA (>= 4.5:1) | `test/contrast.test.ts` |
| Keyword Checker share links round-trip; bad hashes give null | `test/keyword-share.test.ts` |
