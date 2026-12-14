import { openPortal, startCheckout } from "../billing";
import { authed } from "../orpc";

export const billing = {
	checkout: authed.billing.checkout.handler(({ context, input }) =>
		startCheckout(context.session.userId, input.plan),
	),
	portal: authed.billing.portal.handler(({ context }) =>
		openPortal(context.session.userId),
	),
};
