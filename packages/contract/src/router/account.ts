import { oc } from "@orpc/contract";
import { z } from "zod";
import { igAccountSchema } from "./connections";

/** Mirrors `PlanLimits` in `@commentvia/util` (`null` = unlimited). */
export const planLimitsSchema = z.object({
	igAccounts: z.number(),
	liveRules: z.number().nullable(),
	dmsPerMonth: z.number().nullable(),
	trailDays: z.number(),
	replyVariants: z.number(),
	rewind: z.boolean(),
	nextPostRules: z.boolean(),
	inboxAssist: z.boolean(),
	funnelExport: z.boolean(),
	brandingLine: z.boolean(),
});

export const entitlementsSchema = z.object({
	tier: z.enum(["free", "pro"]),
	/** Why: `owner | subscription | comp | trial | free`. */
	reason: z.string(),
	trialDaysLeft: z.number(),
	limits: planLimitsSchema,
});

export const usageSchema = z.object({
	/** Calendar month (UTC), `YYYY-MM`. */
	month: z.string(),
	dmsSent: z.number(),
	/** The plan's monthly DM cap; null = unlimited. */
	dmsLimit: z.number().nullable(),
});

export const accountPayloadSchema = z.object({
	user: z.object({
		id: z.string(),
		name: z.string(),
		email: z.string(),
		image: z.string().nullable(),
	}),
	accounts: z.array(igAccountSchema),
	entitlements: entitlementsSchema,
	usage: usageSchema,
});

export const planSchema = z.object({
	id: z.string(),
	tier: z.enum(["free", "pro"]),
	name: z.string(),
	priceCents: z.number(),
	interval: z.enum(["month", "year"]).nullable(),
	founding: z.boolean(),
});

export const foundingSeatsSchema = z.object({
	seatsLeft: z.number(),
	total: z.number(),
});

/** The user's billing state for the plan screen (T5). */
export const billingStateSchema = z.object({
	/** `free | owner | pro_monthly | pro_yearly | pro_founding_yearly`. */
	plan: z.string(),
	/** Billing status of a paid plan (`active`, `past_due`, `canceled`, ...); null without one. */
	status: z.string().nullable(),
	/** ISO end of the paid period; null without a paid plan. */
	currentPeriodEnd: z.string().nullable(),
	/** Cancelled: Pro stays until `currentPeriodEnd`. */
	cancelAtPeriodEnd: z.boolean(),
	/** "Manage billing" can open (a billing account exists). */
	canManage: z.boolean(),
	/** The founding plan can be bought (seats left, or an invited account keeping the right after its comp). */
	foundingEligible: z.boolean(),
	/** ISO end of complimentary Pro (invited accounts); null otherwise. */
	compUntil: z.string().nullable(),
});

export const planPayloadSchema = z.object({
	entitlements: entitlementsSchema,
	plans: z.array(planSchema),
	foundingSeats: foundingSeatsSchema,
	usage: usageSchema,
	billing: billingStateSchema,
});

export const account = {
	get: oc
		.route({ method: "GET", path: "/account", tags: ["Account"] })
		.output(accountPayloadSchema),
};

/** The upgrade sheet's data; checkout and "Manage billing" are `billing.*`. */
export const plan = {
	get: oc
		.route({ method: "GET", path: "/plan", tags: ["Account"] })
		.output(planPayloadSchema),
};

/** Public (no session) for the website's pricing section; callable from the website origin. */
export const pricing = {
	foundingSeats: oc
		.route({
			method: "GET",
			path: "/pricing/founding-seats",
			tags: ["Account"],
		})
		.output(foundingSeatsSchema),
};

export type AccountPayload = z.infer<typeof accountPayloadSchema>;
export type PlanPayload = z.infer<typeof planPayloadSchema>;
export type Entitlements = z.infer<typeof entitlementsSchema>;
export type FoundingSeats = z.infer<typeof foundingSeatsSchema>;
export type BillingState = z.infer<typeof billingStateSchema>;
