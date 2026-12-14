import { getDashboardPayload } from "../db/queries";
import { authed } from "../orpc";

export const dashboard = authed.dashboard.handler(({ context, input }) =>
	getDashboardPayload(context.session.userId, input?.range ?? "30d"),
);
