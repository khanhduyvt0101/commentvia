/**
 * Upgrade sheet logic (design-spec §5.7, pricing.md §2-3), pure so it is tested: which plans the toggle offers,
 * price text, the Pro gains in moment order, the header lines from the user's own counts, and when the post-checkout
 * poll stops.
 */
import type { PlanPayload } from "@commentvia/api-client";

export type UpgradeMoment =
	| "rule_limit"
	| "trail"
	| "held"
	| "plan"
	| "next_post"
	| "inbox_assist"
	| "scan";

export const UPGRADE_MOMENTS: readonly UpgradeMoment[] = [
	"rule_limit",
	"trail",
	"held",
	"plan",
	"next_post",
	"inbox_assist",
	"scan",
];

export const momentFrom = (value: string | null | undefined): UpgradeMoment =>
	(UPGRADE_MOMENTS as readonly string[]).includes(value ?? "")
		? (value as UpgradeMoment)
		: "plan";

export type PaidPlanId = "pro_monthly" | "pro_yearly" | "pro_founding_yearly";

export type PlanOption = {
	id: PaidPlanId;
	priceCents: number;
	interval: "month" | "year";
	founding: boolean;
};

const ORDER: PaidPlanId[] = [
	"pro_monthly",
	"pro_yearly",
	"pro_founding_yearly",
];

/**
 * Paid plans for the toggle, monthly first. Founding only while seats remain or the account keeps the right
 * (`billing.foundingEligible`); prices come from the server's plan list, never from the client.
 */
export const planOptions = (
	data: Pick<PlanPayload, "plans" | "foundingSeats" | "billing">,
): PlanOption[] => {
	const foundingOpen =
		data.foundingSeats.seatsLeft > 0 || data.billing.foundingEligible;
	return ORDER.flatMap((id) => {
		const plan = data.plans.find((item) => item.id === id);
		if (!plan || plan.tier !== "pro" || !plan.interval) return [];
		if (plan.founding && !foundingOpen) return [];
		return [
			{
				id,
				priceCents: plan.priceCents,
				interval: plan.interval,
				founding: plan.founding,
			},
		];
	});
};

/** The plan selected when the sheet opens: yearly when offered (best value), else the first. */
export const defaultPlan = (options: PlanOption[]): PaidPlanId | null =>
	options.find((option) => option.id === "pro_yearly")?.id ??
	options[0]?.id ??
	null;

/** "$15", "$120", "$9.50" in the user's locale (USD; whole dollars without decimals). */
export const formatPrice = (cents: number, locale: string): string =>
	new Intl.NumberFormat(locale, {
		style: "currency",
		currency: "USD",
		minimumFractionDigits: cents % 100 ? 2 : 0,
		maximumFractionDigits: cents % 100 ? 2 : 0,
	}).format(cents / 100);

/** Per-month equivalent of a yearly price (rounded to the cent), for "= $10 / month". */
export const monthlyEquivalentCents = (option: PlanOption): number =>
	option.interval === "year"
		? Math.round(option.priceCents / 12)
		: option.priceCents;

/** Percent saved by paying yearly instead of 12 x `monthlyCents` (e.g. $120 vs $15 -> 33). */
export const yearlySavingPercent = (
	option: PlanOption,
	monthlyCents: number | undefined,
): number => {
	if (option.interval !== "year" || !monthlyCents) return 0;
	const full = monthlyCents * 12;
	return Math.max(0, Math.round(((full - option.priceCents) / full) * 100));
};

export type Gain =
	| "held"
	| "rules"
	| "dms"
	| "trail"
	| "inboxAssist"
	| "nextPost"
	| "branding";

const GAINS: Gain[] = [
	"dms",
	"rules",
	"trail",
	"inboxAssist",
	"nextPost",
	"branding",
];

const FIRST: Partial<Record<UpgradeMoment, Gain>> = {
	held: "held",
	rule_limit: "rules",
	trail: "trail",
	inbox_assist: "inboxAssist",
	next_post: "nextPost",
};

/**
 * Pro gains, the one that matches the moment first (e.g. held -> "Send your 38 held DMs now"). The held line only
 * appears when there are held comments to send.
 */
export const gainsFor = (moment: UpgradeMoment, heldCount: number): Gain[] => {
	const first = FIRST[moment];
	const list = GAINS.filter((gain) => gain !== first);
	if (heldCount > 0 && first !== "held") list.unshift("held");
	if (first === "held") return heldCount > 0 ? ["held", ...list] : list;
	return first ? [first, ...list] : list;
};

/** Header numbers from `tally.get` 7d: only the ones above zero, in this order. */
export const headerLines = (
	counts: { matched: number; sent: number; held: number } | undefined,
): { key: "matched" | "sent" | "held"; n: number }[] =>
	counts
		? (["matched", "sent", "held"] as const)
				.map((key) => ({ key, n: counts[key] }))
				.filter((line) => line.n > 0)
		: [];

export const CHECKOUT_POLL_MS = 2_000;
export const CHECKOUT_TIMEOUT_MS = 30_000;

/**
 * After `?checkout=done`: keep polling `plan.get` until the subscription turns the account Pro, or give up after
 * 30 s ("We'll email you when it's active"). A trial or an invited (comp) Pro does not count: it was Pro before.
 */
export const checkoutPollState = (
	entitlements: { tier: string; reason: string } | undefined,
	elapsedMs: number,
): "waiting" | "active" | "timeout" => {
	if (entitlements?.tier === "pro" && entitlements.reason === "subscription")
		return "active";
	return elapsedMs >= CHECKOUT_TIMEOUT_MS ? "timeout" : "waiting";
};
