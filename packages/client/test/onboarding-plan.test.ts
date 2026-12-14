import { describe, expect, test } from "bun:test";
import { pickBanner } from "../app/lib/banners";
import {
	nextStep,
	parseKeywordList,
	readDraft,
	shouldShowOnboarding,
	starterTemplate,
} from "../app/lib/onboarding";
import {
	CHECKOUT_TIMEOUT_MS,
	checkoutPollState,
	defaultPlan,
	formatPrice,
	gainsFor,
	headerLines,
	momentFrom,
	monthlyEquivalentCents,
	yearlySavingPercent,
	planOptions,
} from "../app/lib/plan-sheet";

const plans = [
	{
		id: "free",
		tier: "free" as const,
		name: "Free",
		priceCents: 0,
		interval: null,
		founding: false,
	},
	{
		id: "pro_monthly",
		tier: "pro" as const,
		name: "Pro",
		priceCents: 1500,
		interval: "month" as const,
		founding: false,
	},
	{
		id: "pro_yearly",
		tier: "pro" as const,
		name: "Pro",
		priceCents: 12000,
		interval: "year" as const,
		founding: false,
	},
	{
		id: "pro_founding_yearly",
		tier: "pro" as const,
		name: "Pro founding",
		priceCents: 9600,
		interval: "year" as const,
		founding: true,
	},
];
const billing = (foundingEligible: boolean) => ({
	plan: "free",
	status: null,
	currentPeriodEnd: null,
	cancelAtPeriodEnd: false,
	canManage: false,
	foundingEligible,
	compUntil: null,
});

describe("onboarding templates", () => {
	const dict: Record<string, string> = {
		"onboarding.template.recipes.name": "Recipe link",
		"onboarding.template.recipes.keywords": "RECIPE, link ,recipe,  ",
		"onboarding.template.recipes.dm": "Here is the recipe:",
		"onboarding.template.recipes.reply1": "Sent! Check your DMs",
		"onboarding.template.recipes.reply2": " ",
		"onboarding.template.recipes.reply3": "On its way",
	};
	test("a chip picks its localized keywords, DM text and public replies", () => {
		const template = starterTemplate("recipes", (key) => dict[key] ?? "");
		expect(template.keywords).toEqual(["RECIPE", "link"]);
		expect(template.dmMessage).toBe("Here is the recipe:");
		expect(template.replyVariants).toEqual([
			"Sent! Check your DMs",
			"On its way",
		]);
	});
	test("a template without keywords falls back to LINK", () => {
		expect(starterTemplate("other", () => "").keywords).toEqual(["LINK"]);
	});
	test("keyword lists split on Latin, Arabic and CJK commas", () => {
		expect(parseKeywordList("وصفة، LINK")).toEqual(["وصفة", "LINK"]);
		expect(parseKeywordList("链接，LINK、link")).toEqual(["链接", "LINK"]);
	});
	test("Home redirects only while there is no rule and onboarding was never dismissed", () => {
		expect(shouldShowOnboarding(0, false)).toBe(true);
		expect(shouldShowOnboarding(0, true)).toBe(false);
		expect(shouldShowOnboarding(2, false)).toBe(false);
		expect(shouldShowOnboarding(undefined, false)).toBe(false);
	});
	test("without a connected account the scan is skipped", () => {
		expect(nextStep("template", false)).toBe("connect");
		expect(nextStep("connect", true)).toBe("scan");
		expect(nextStep("connect", false)).toBe("live");
		expect(nextStep("scan", true)).toBe("live");
	});
	test("the saved draft survives a round trip and rejects junk", () => {
		expect(
			readDraft(JSON.stringify({ niche: "digital", link: "https://a.co" })),
		).toEqual({
			niche: "digital",
			link: "https://a.co",
		});
		expect(readDraft("{bad")).toBeNull();
		expect(readDraft(JSON.stringify({ niche: "cars", link: "" }))).toBeNull();
	});
});

describe("banner priority", () => {
	const base = {
		accounts: [{ username: "maya", status: "connected" }],
		held: 0,
		entitlements: { reason: "trial", trialDaysLeft: 9 },
		usage: { dmsSent: 0, dmsLimit: null },
	};
	test("disconnected beats held beats trial ending beats usage", () => {
		const all = {
			accounts: [{ username: "maya", status: "expired" }],
			held: 38,
			entitlements: { reason: "trial", trialDaysLeft: 2 },
			usage: { dmsSent: 900, dmsLimit: 1000 },
		};
		expect(pickBanner(all)?.kind).toBe("disconnected");
		expect(pickBanner({ ...all, accounts: base.accounts })).toEqual({
			kind: "held",
			n: 38,
		});
		expect(pickBanner({ ...all, accounts: base.accounts, held: 0 })).toEqual({
			kind: "trial",
			days: 2,
		});
		expect(
			pickBanner({
				...all,
				accounts: base.accounts,
				held: 0,
				entitlements: { reason: "free", trialDaysLeft: 0 },
			}),
		).toEqual({ kind: "usage", used: 900, limit: 1000 });
	});
	test("no banner without a reason: trial with more than 3 days, usage under 80%", () => {
		expect(pickBanner(base)).toBeNull();
		expect(
			pickBanner({ ...base, usage: { dmsSent: 799, dmsLimit: 1000 } }),
		).toBeNull();
		expect(
			pickBanner({
				...base,
				entitlements: { reason: "trial", trialDaysLeft: 3 },
			})?.kind,
		).toBe("trial");
	});
});

describe("plan toggle", () => {
	test("founding shows while seats remain or the account kept the right", () => {
		const ids = (seatsLeft: number, eligible: boolean) =>
			planOptions({
				plans,
				foundingSeats: { seatsLeft, total: 200 },
				billing: billing(eligible),
			}).map((option) => option.id);
		expect(ids(200, false)).toEqual([
			"pro_monthly",
			"pro_yearly",
			"pro_founding_yearly",
		]);
		expect(ids(0, false)).toEqual(["pro_monthly", "pro_yearly"]);
		expect(ids(0, true)).toEqual([
			"pro_monthly",
			"pro_yearly",
			"pro_founding_yearly",
		]);
	});
	test("yearly is preselected; prices format per locale; yearly saves 33%", () => {
		const options = planOptions({
			plans,
			foundingSeats: { seatsLeft: 0, total: 200 },
			billing: billing(false),
		});
		expect(defaultPlan(options)).toBe("pro_yearly");
		expect(defaultPlan([])).toBeNull();
		expect(formatPrice(1500, "en")).toBe("$15");
		expect(formatPrice(950, "en")).toBe("$9.50");
		expect(formatPrice(12000, "de")).toMatch(/^120\s\$$/u);
		const yearly = options[1];
		if (!yearly) throw new Error("yearly missing");
		expect(monthlyEquivalentCents(yearly)).toBe(1000);
		expect(yearlySavingPercent(yearly, 1500)).toBe(33);
		expect(
			yearlySavingPercent(options[0] as (typeof options)[number], 1500),
		).toBe(0);
	});
	test("the moment's gain comes first; held only with held comments", () => {
		expect(gainsFor("rule_limit", 0)[0]).toBe("rules");
		expect(gainsFor("held", 38)[0]).toBe("held");
		expect(gainsFor("held", 0)).not.toContain("held");
		expect(gainsFor("plan", 5)[0]).toBe("held");
		expect(momentFrom("bogus")).toBe("plan");
		expect(momentFrom("trail")).toBe("trail");
	});
	test("header lines omit zeros and never invent", () => {
		expect(headerLines(undefined)).toEqual([]);
		expect(headerLines({ matched: 1208, sent: 0, held: 38 })).toEqual([
			{ key: "matched", n: 1208 },
			{ key: "held", n: 38 },
		]);
	});
});

describe("checkout return polling", () => {
	test("stops when a subscription makes the account Pro", () => {
		expect(
			checkoutPollState({ tier: "pro", reason: "subscription" }, 4_000),
		).toBe("active");
	});
	test("a trial or invited Pro is not the purchase; it times out after 30 s", () => {
		expect(checkoutPollState({ tier: "pro", reason: "trial" }, 10_000)).toBe(
			"waiting",
		);
		expect(
			checkoutPollState({ tier: "pro", reason: "comp" }, CHECKOUT_TIMEOUT_MS),
		).toBe("timeout");
		expect(checkoutPollState(undefined, CHECKOUT_TIMEOUT_MS - 1)).toBe(
			"waiting",
		);
	});
});
