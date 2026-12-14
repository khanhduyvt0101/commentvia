import { listConnections } from "../connections";
import { authed } from "../orpc";

export const connections = {
	list: authed.connections.list.handler(({ context }) =>
		listConnections(context.session.userId),
	),
};
