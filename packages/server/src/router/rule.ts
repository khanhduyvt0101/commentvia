import { authed } from "../orpc";
import {
	createRule,
	deleteRule,
	getRule,
	listRules,
	setRuleLive,
	updateRule,
} from "../rule-store";

export const rule = {
	list: authed.rule.list.handler(({ context, input }) =>
		listRules(context.session.userId, input?.utcOffsetMinutes),
	),
	get: authed.rule.get.handler(({ context, input }) =>
		getRule(context.session.userId, input.id, input.utcOffsetMinutes),
	),
	create: authed.rule.create.handler(({ context, input }) =>
		createRule(context.session.userId, input),
	),
	update: authed.rule.update.handler(({ context, input }) =>
		updateRule(context.session.userId, input),
	),
	setLive: authed.rule.setLive.handler(({ context, input }) =>
		setRuleLive(context.session.userId, input.id, input.live),
	),
	delete: authed.rule.delete.handler(({ context, input }) =>
		deleteRule(context.session.userId, input.id),
	),
};
