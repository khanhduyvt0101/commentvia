import { authed } from "../orpc";
import {
	exportTrailCsv,
	getTally,
	getTrailRow,
	listTrail,
} from "../trail-store";

export const trail = {
	list: authed.trail.list.handler(({ context, input }) =>
		listTrail(context.session.userId, input ?? {}),
	),
	get: authed.trail.get.handler(({ context, input }) =>
		getTrailRow(context.session.userId, input.id),
	),
	exportCsv: authed.trail.exportCsv.handler(({ context, input }) =>
		exportTrailCsv(context.session.userId, input ?? {}),
	),
};

export const tally = {
	get: authed.tally.get.handler(({ context, input }) =>
		getTally(context.session.userId, input.range, input.utcOffsetMinutes),
	),
};
