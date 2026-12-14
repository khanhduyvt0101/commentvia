/**
 * Who gets Pro, and what happens to a DM when a Free account is over its monthly cap (pricing.md, design-spec §6.2).
 * Pure: the server decides with these, the app only displays the result.
 */
import { HELD_DAYS, limits, type PlanLimits, planById, type Tier, TRIAL_DAYS } from "./plans.ts";

const DAY_MS = 86_400_000;

export type Instant = Date | string | number;
export type EntitlementReason = "owner" | "comp" | "subscription" | "trial" | "free";

export interface EntitlementInput {
  /** Subscription plan id (`pro_monthly`, ...), `owner` for the owner's account, or `free`/null. */
  plan?: string | null;
  /** Billing status of that plan: `active`, `trialing`, `past_due`, `canceled`, `revoked`, ... */
  subscriptionStatus?: string | null;
  currentPeriodEnd?: Instant | null;
  /** First successful Instagram connection (the reverse trial starts then, not at sign-up). */
  trialStartedAt?: Instant | null;
  /** Complimentary Pro until this instant (invited accounts). */
  compUntil?: Instant | null;
  now: Instant;
}

export interface Entitlements {
  tier: Tier;
  reason: EntitlementReason;
  /** Whole days of trial left (rounded up), 0 when no trial is running. */
  trialDaysLeft: number;
  limits: Readonly<PlanLimits>;
}

const toMs = (value: Instant | null | undefined): number | null => {
  if (value === null || value === undefined) return null;
  const ms = value instanceof Date ? value.getTime() : typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
};

/** Statuses that keep a paid plan working (past_due: the billing retries; access stays until it gives up). */
const LIVE_STATUSES = new Set(["active", "trialing", "past_due"]);
const CANCELLED_STATUSES = new Set(["canceled", "cancelled"]);

const subscriptionIsPro = (input: EntitlementInput, now: number) => {
  const plan = input.plan ? planById(input.plan) : undefined;
  if (!plan || plan.tier !== "pro") return false;
  const status = input.subscriptionStatus ?? "";
  // The billing webhook keeps the status current, so a live status is Pro whatever the period end says.
  if (LIVE_STATUSES.has(status)) return true;
  // Cancelled stays Pro until the paid period ends.
  const periodEnd = toMs(input.currentPeriodEnd);
  return CANCELLED_STATUSES.has(status) && periodEnd !== null && periodEnd > now;
};

export const trialDaysLeft = (trialStartedAt: Instant | null | undefined, now: Instant): number => {
  const start = toMs(trialStartedAt);
  const at = toMs(now);
  if (start === null || at === null) return 0;
  const left = start + TRIAL_DAYS * DAY_MS - at;
  return left > 0 ? Math.ceil(left / DAY_MS) : 0;
};

export const entitlementsFor = (input: EntitlementInput): Entitlements => {
  const now = toMs(input.now) ?? Date.now();
  const daysLeft = trialDaysLeft(input.trialStartedAt, now);
  const pro = (reason: EntitlementReason): Entitlements => ({
    tier: "pro",
    reason,
    trialDaysLeft: daysLeft,
    limits: limits.pro,
  });
  if (input.plan === "owner") return pro("owner");
  if (subscriptionIsPro(input, now)) return pro("subscription");
  const compUntil = toMs(input.compUntil);
  if (compUntil !== null && compUntil > now) return pro("comp");
  if (daysLeft > 0) return pro("trial");
  return { tier: "free", reason: "free", trialDaysLeft: 0, limits: limits.free };
};

export type CapDecision = "send" | "send_forgiven" | "hold";

export interface CapInput {
  tier: Tier;
  /** DMs already sent this calendar month (UTC), before this one. */
  monthUsage: number;
  /** When this account's one forgiven overage month started; null = never used. */
  forgivenAt?: Instant | null;
  now: Instant;
  /** Monthly cap; defaults to the Free plan's. null = unlimited. */
  limit?: number | null;
}

const sameUtcMonth = (a: number, b: number) => {
  const x = new Date(a);
  const y = new Date(b);
  return x.getUTCFullYear() === y.getUTCFullYear() && x.getUTCMonth() === y.getUTCMonth();
};

/**
 * Viral Safety Net: under the cap -> `send`; first time over the cap the rest of that month is sent in full
 * (`send_forgiven`, the caller records `forgivenAt = now` once); over the cap after the forgiven month -> `hold`.
 */
export const capDecision = (input: CapInput): CapDecision => {
  if (input.tier === "pro") return "send";
  const limit = input.limit === undefined ? limits.free.dmsPerMonth : input.limit;
  if (limit === null || input.monthUsage < limit) return "send";
  const forgivenAt = toMs(input.forgivenAt);
  const now = toMs(input.now) ?? Date.now();
  if (forgivenAt === null || sameUtcMonth(forgivenAt, now)) return "send_forgiven";
  return "hold";
};

export type HeldOutcome = "queue" | "expire";

/** A held comment can still be sent (queued, paced) only while it is younger than Meta's 7-day window. */
export const heldOutcome = (input: { commentCreatedAt: Instant; now: Instant }): HeldOutcome => {
  const created = toMs(input.commentCreatedAt);
  const now = toMs(input.now);
  if (created === null || now === null) return "expire";
  return now - created < HELD_DAYS * DAY_MS ? "queue" : "expire";
};
