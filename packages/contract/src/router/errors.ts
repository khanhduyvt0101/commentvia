import { z } from "zod";

/**
 * Typed errors of the app procedures (oRPC `.errors`). The app checks `error.code`:
 * - `rule_limit`: Free plan already has `limit` live rules; show the inline upgrade card (design-spec §5.4).
 * - `pro_required`: a Pro-only field or action (`feature` = `next_post | inbox_assist | followers_only |
 *   reply_variants | export`); show the upgrade sheet.
 * - `not_connected`: no connected Instagram account (or the connection is off on this server).
 * - `connection_expired`: Instagram rejected the stored token; show "Reconnect Instagram".
 * - `instagram_error`: any other Instagram failure; show "Try again".
 * Not found / not yours is the standard `NOT_FOUND` (404): another user's ids are indistinguishable from unknown ones.
 */
export const appErrors = {
	rule_limit: {
		status: 403,
		message: "Your plan's live rule limit is reached.",
		data: z.object({ limit: z.number(), live: z.number() }),
	},
	pro_required: {
		status: 403,
		message: "This needs Pro.",
		data: z.object({
			feature: z.enum([
				"next_post",
				"inbox_assist",
				"followers_only",
				"reply_variants",
				"export",
			]),
			/** For `reply_variants`: the plan's maximum. */
			limit: z.number().optional(),
		}),
	},
	not_connected: {
		status: 409,
		message: "Connect an Instagram account first.",
	},
	connection_expired: {
		status: 409,
		message: "Instagram needs to be reconnected.",
	},
	instagram_error: {
		status: 502,
		message: "Instagram did not answer. Try again.",
	},
	/** Billing is not set up on this server or the provider refused/failed: show "Billing is not available yet". */
	billing_unavailable: {
		status: 503,
		message: "Billing is not available right now. Try again later.",
	},
	/** All founding seats are taken: offer the regular yearly plan. */
	founding_sold_out: {
		status: 409,
		message: "The founding offer is sold out.",
	},
	/** The user already has a paid plan: open "Manage billing" instead. */
	already_subscribed: {
		status: 409,
		message: "You already have Pro.",
	},
	/** "Manage billing" before any purchase. */
	no_billing_account: {
		status: 409,
		message: "There is no billing account yet.",
	},
} as const;

export type AppErrorCode = keyof typeof appErrors;
export type ProFeature = z.infer<
	(typeof appErrors)["pro_required"]["data"]
>["feature"];
