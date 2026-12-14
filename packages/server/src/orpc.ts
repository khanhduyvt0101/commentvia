import { contract } from "@commentvia/contract";
import { implement, ORPCError } from "@orpc/server";
import { getSession } from "./session";

/** Every `/rpc` call carries the request headers so procedures can read the better-auth session cookie. */
export type RpcContext = { headers: Headers };

export const procedure = implement(contract).$context<RpcContext>();

/** Procedures that read a user's rules, events or connections: signed out = 401, else `context.session`. */
export const authed = procedure.use(async ({ context, next }) => {
	const session = await getSession(context.headers);
	if (!session) {
		throw new ORPCError("UNAUTHORIZED", { message: "Sign in first." });
	}
	return next({ context: { session } });
});
