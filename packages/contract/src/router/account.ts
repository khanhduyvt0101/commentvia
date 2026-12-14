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

export const planPayloadSchema = z.object({
	entitlements: entitlementsSchema,
	plans: z.array(planSchema),
	foundingSeats: foundingSeatsSchema,
	usage: usageSchema,
});

export const account = {
	get: oc
		.route({ method: "GET", path: "/account", tags: ["Account"] })
		.output(accountPayloadSchema),
};

/** The upgrade sheet's data. Checkout and the billing portal come with billing (T5). */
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
