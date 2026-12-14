/**
 * The plan catalogue (pricing.md): one source for the website pricing section, the app's plan sheet, entitlements and
 * the server's checkout. Prices are USD cents; limits are data (`null` = unlimited).
 */
import { z } from "zod";

// Schemas are marked pure so bundles that only read the catalogue (the website) leave zod out.

export const tierSchema = /* @__PURE__ */ z.enum(["free", "pro"]);
export type Tier = z.infer<typeof tierSchema>;

export const planIdSchema = /* @__PURE__ */ z.enum(["free", "pro_monthly", "pro_yearly", "pro_founding_yearly"]);
export type PlanId = z.infer<typeof planIdSchema>;

/** Plans a checkout can be opened for. */
export const paidPlanIdSchema = /* @__PURE__ */ planIdSchema.exclude(["free"]);
export type PaidPlanId = z.infer<typeof paidPlanIdSchema>;

/** Reverse trial length, counted from the first successful Instagram connection. */
export const TRIAL_DAYS = 14;
/** Founding price seats (counted server-side from active founding subscriptions). */
export const FOUNDING_SEATS = 200;
/** Meta allows a private reply within 7 days of the comment; held comments expire after that. */
export const HELD_DAYS = 7;

export interface PlanLimits {
  igAccounts: number;
  /** Live (enabled) rules; null = unlimited. */
  liveRules: number | null;
  /** DMs per calendar month (UTC); null = unlimited (paced). */
  dmsPerMonth: number | null;
  /** Visible Delivery Trail history in days. */
  trailDays: 7 | 90;
  /** Rotating public reply variants per rule. */
  replyVariants: number;
  /** The missed-comment scan can send (Rewind 7); Free sees the count only. */
  rewind: boolean;
  nextPostRules: boolean;
  inboxAssist: boolean;
  /** Per-rule funnel and CSV export. */
  funnelExport: boolean;
  /** "Sent with CommentVia" line in the DM. */
  brandingLine: boolean;
}

export const limits: Readonly<Record<Tier, Readonly<PlanLimits>>> = {
  free: {
    igAccounts: 1,
    liveRules: 3,
    dmsPerMonth: 1000,
    trailDays: 7,
    replyVariants: 3,
    rewind: false,
    nextPostRules: false,
    inboxAssist: false,
    funnelExport: false,
    brandingLine: true,
  },
  pro: {
    igAccounts: 1,
    liveRules: null,
    dmsPerMonth: null,
    trailDays: 90,
    replyVariants: 10,
    rewind: true,
    nextPostRules: true,
    inboxAssist: true,
    funnelExport: true,
    brandingLine: false,
  },
};

export interface Plan {
  id: PlanId;
  tier: Tier;
  name: string;
  /** Price in USD cents per `interval`; 0 = free. */
  priceCents: number;
  /** Billing interval; null for Free. */
  interval: "month" | "year" | null;
  /** Limited founding offer (annual only, `FOUNDING_SEATS` seats). */
  founding: boolean;
}

/** The catalogue: the pricing page renders it, the API only opens checkouts for ids in it. */
export const plans: readonly Plan[] = [
  { id: "free", tier: "free", name: "Free", priceCents: 0, interval: null, founding: false },
  { id: "pro_monthly", tier: "pro", name: "Pro", priceCents: 1500, interval: "month", founding: false },
  { id: "pro_yearly", tier: "pro", name: "Pro", priceCents: 12000, interval: "year", founding: false },
  { id: "pro_founding_yearly", tier: "pro", name: "Pro founding", priceCents: 9600, interval: "year", founding: true },
];

export const planById = (id: string): Plan | undefined => plans.find((plan) => plan.id === id);

/** Monthly equivalent in cents (yearly / 12, rounded): 1000 for $120/year. */
export const monthlyCents = (plan: Plan): number =>
  plan.interval === "year" ? Math.round(plan.priceCents / 12) : plan.priceCents;

/** `$9` or `$9.50`. */
export function formatPrice(cents: number): string {
  const dollars = cents / 100;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
}
