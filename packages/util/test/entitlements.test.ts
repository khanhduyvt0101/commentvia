import { expect, test } from "bun:test";
import {
	capDecision,
	entitlementsFor,
	heldOutcome,
} from "../lib/entitlements.ts";
import { limits } from "../lib/plans.ts";

// Money: who gets Pro, and when a Free account's DM is sent, forgiven or held.
const day = 86_400_000;
const now = new Date("2026-12-15T12:00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * day);
const later = (days: number) => new Date(now.getTime() + days * day);

test("the trial runs 14 days from the first Instagram connection", () => {
	expect(entitlementsFor({ now })).toMatchObject({
		tier: "free",
		reason: "free",
		trialDaysLeft: 0,
		limits: limits.free,
	});
	expect(entitlementsFor({ trialStartedAt: now, now })).toMatchObject({
		tier: "pro",
		reason: "trial",
		trialDaysLeft: 14,
	});
	expect(entitlementsFor({ trialStartedAt: ago(11), now }).trialDaysLeft).toBe(
		3,
	);
	expect(
		entitlementsFor({ trialStartedAt: ago(13.5), now }).trialDaysLeft,
	).toBe(1);
	expect(entitlementsFor({ trialStartedAt: ago(14), now })).toMatchObject({
		tier: "free",
		trialDaysLeft: 0,
	});
});

test("comp beats free, owner is always pro, unknown plans are free", () => {
	expect(
		entitlementsFor({ compUntil: later(30), trialStartedAt: ago(40), now }),
	).toMatchObject({ tier: "pro", reason: "comp" });
	expect(entitlementsFor({ compUntil: ago(1), now }).tier).toBe("free");
	expect(entitlementsFor({ plan: "owner", now })).toMatchObject({
		tier: "pro",
		reason: "owner",
		limits: limits.pro,
	});
	expect(
		entitlementsFor({ plan: "pro", subscriptionStatus: "active", now }).tier,
	).toBe("free");
});

test("a subscription is pro while live; cancelled stays pro until the period ends", () => {
	const sub = { plan: "pro_monthly", now };
	expect(
		entitlementsFor({ ...sub, subscriptionStatus: "active" }),
	).toMatchObject({ tier: "pro", reason: "subscription" });
	expect(
		entitlementsFor({
			...sub,
			subscriptionStatus: "canceled",
			currentPeriodEnd: later(3),
		}),
	).toMatchObject({ tier: "pro", reason: "subscription" });
	expect(
		entitlementsFor({
			...sub,
			subscriptionStatus: "canceled",
			currentPeriodEnd: ago(1).toISOString(),
		}).tier,
	).toBe("free");
	expect(entitlementsFor({ ...sub, subscriptionStatus: "revoked" }).tier).toBe(
		"free",
	);
});

test("cap: send under the limit, forgive the first over-cap month once, then hold", () => {
	const free = { tier: "free" as const, now };
	expect(capDecision({ ...free, monthUsage: 999 })).toBe("send");
	expect(capDecision({ ...free, monthUsage: 1000 })).toBe("send_forgiven");
	expect(
		capDecision({
			...free,
			monthUsage: 5000,
			forgivenAt: new Date("2026-12-01T00:00:00Z"),
		}),
	).toBe("send_forgiven");
	expect(
		capDecision({
			...free,
			monthUsage: 1000,
			forgivenAt: new Date("2026-11-30T23:59:59Z"),
		}),
	).toBe("hold");
	expect(
		capDecision({
			...free,
			monthUsage: 1000,
			forgivenAt: "2025-12-20T00:00:00Z",
		}),
	).toBe("hold");
	expect(
		capDecision({ tier: "pro", monthUsage: 99_999, forgivenAt: ago(60), now }),
	).toBe("send");
	expect(capDecision({ ...free, monthUsage: 10, limit: 10 })).toBe(
		"send_forgiven",
	);
});

test("held comments queue only inside Meta's 7-day window", () => {
	expect(heldOutcome({ commentCreatedAt: ago(6.99), now })).toBe("queue");
	expect(heldOutcome({ commentCreatedAt: ago(7), now })).toBe("expire");
	expect(heldOutcome({ commentCreatedAt: ago(8), now })).toBe("expire");
	expect(heldOutcome({ commentCreatedAt: "not a date", now })).toBe("expire");
});
