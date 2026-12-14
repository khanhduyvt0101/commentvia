import { oc } from "@orpc/contract";
import { z } from "zod";
import { appErrors } from "./errors";

/** Paid plan ids (`paidPlanIdSchema` in `@commentvia/util` `plans.ts`). */
export const paidPlanSchema = z.enum([
	"pro_monthly",
	"pro_yearly",
	"pro_founding_yearly",
]);

export const billingUrlSchema = z.object({ url: z.string() });

/**
 * Billing (T5). `checkout` opens a hosted secure checkout in a new tab and returns to `<app>/plan?checkout=done`; the
 * plan turns Pro when the billing webhook lands (poll `plan.get`). `portal` opens "Manage billing" (cancel, card,
 * invoices). The app tracks `checkout_started` itself; the server reports money facts from the webhook only.
 */
export const billing = {
	checkout: oc
		.route({ method: "POST", path: "/billing/checkout", tags: ["Billing"] })
		.input(z.object({ plan: paidPlanSchema }))
		.errors({
			billing_unavailable: appErrors.billing_unavailable,
			founding_sold_out: appErrors.founding_sold_out,
			already_subscribed: appErrors.already_subscribed,
		})
		.output(billingUrlSchema),
	portal: oc
		.route({ method: "POST", path: "/billing/portal", tags: ["Billing"] })
		.errors({
			billing_unavailable: appErrors.billing_unavailable,
			no_billing_account: appErrors.no_billing_account,
		})
		.output(billingUrlSchema),
};

export type PaidPlan = z.infer<typeof paidPlanSchema>;
