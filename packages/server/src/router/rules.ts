import { listDashboardRules } from "../db/queries";
import { authed } from "../orpc";

export const rules = authed.rules.handler(({ context }) =>
	listDashboardRules(context.session.userId),
);
