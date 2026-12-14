import { getAccount, getPlan } from "../account";
import { loadFoundingSeats } from "../entitlements";
import { authed, procedure } from "../orpc";

export const account = {
	get: authed.account.get.handler(({ context }) =>
		getAccount(context.session.userId),
	),
};

export const plan = {
	get: authed.plan.get.handler(({ context }) =>
		getPlan(context.session.userId),
	),
};

/** Public: the website's pricing section reads it (CORS for the website origin in `src/app.ts`). */
export const pricing = {
	foundingSeats: procedure.pricing.foundingSeats.handler(() =>
		loadFoundingSeats(),
	),
};
