import { recentMedia, runScan } from "../instagram-reads";
import { authed } from "../orpc";

export const media = {
	recent: authed.media.recent.handler(({ context, input }) =>
		recentMedia(context.session.userId, input ?? {}),
	),
};

/** Dry run only (no `scan.send` yet: see the contract's TODO). */
export const scan = {
	run: authed.scan.run.handler(({ context, input }) =>
		runScan(context.session.userId, input),
	),
};
