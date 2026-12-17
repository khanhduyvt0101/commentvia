/**
 * The event catalogue of this product: every event the server and the website may track, with its properties.
 * Add an event here first; `track` in both packages is typed from it, so a wrong name or property fails typecheck.
 * Names: object_action, past tense, snake_case. No personal data and no free text in properties
 * (kit/core/docs/standards/tracking.md). `CoreEvents` are the names shared by every platform; do not rename them.
 */
import type { CoreEvents, TouchProps } from "@kit/watch/kit/events";

export interface Events extends CoreEvents {
  sign_in_link_requested: {};
  sign_in_link_failed: {};
  email_sent: { email_kind: string };
  email_failed: { email_kind: string };
  order_refunded: { order_id: string };
  /** An app install's first launch claimed where it came from (server `lib/attribution.ts`); `match` = how. */
  install_attributed: { platform: string; match: string } & TouchProps;
  /** A `/go/` link was followed (website `app/routes/go.ts`); `code` only for a short code `/go/<code>`. */
  link_clicked: {
    code?: string;
    utm_source: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_content?: string;
    path: string;
  };
  /** System events carry `is_internal` themselves (tracking.md rule 6): true for test-mode traffic. */
  webhook_received: { provider: string; event_type: string; is_internal: boolean };
  webhook_rejected: { provider: string; reason: "bad_signature" | "invalid_payload"; is_internal: boolean };
  housekeeping_finished: { verifications: number; sessions: number; is_internal: boolean };
  /** Example event of the oRPC router (`server/lib/router.ts`). */
  note_added: {};
  /** Money fact sent by the billing webhook only (tracking.md rule 3): a paid renewal. */
  subscription_renewed: { order_id: string; amount_cents: number; currency: string };
  /** Onboarding step reached (app `/onboarding`); `step` = `template | connect | scan | live`. */
  onboarding_step: { step: string };
  /** Missed-comment scan finished; counts as `countBucket` codes, never raw numbers of a user. */
  scan_completed: { found_bucket: CountBucket; expiring_bucket: CountBucket };
  /** A rule was saved for the first time. */
  rule_created: { has_next_post: boolean; inbox_assist: boolean };
  /** The upgrade sheet opened; `moment` = `scan | held | rule_limit | inbox_assist | next_post | trail | plan`. */
  upgrade_viewed: { moment: string };
  /** Keyword Checker run (website); bucket of matched lines, never the text. */
  keyword_checked: { result_bucket: CountBucket };
  /** Delivery Trail CSV exported. */
  trail_exported: {};
}

export type CountBucket = "0" | "1-9" | "10-49" | "50-199" | "200+";

/** Coarse count for event properties (a user's exact numbers stay out of analytics). */
export const countBucket = (count: number): CountBucket => {
  if (!(count > 0)) return "0";
  if (count < 10) return "1-9";
  if (count < 50) return "10-49";
  if (count < 200) return "50-199";
  return "200+";
};
