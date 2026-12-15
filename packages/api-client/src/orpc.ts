import type { contract } from "@commentvia/contract";
import { getDefaultApiBaseUrl, trimTrailingSlash } from "@commentvia/util";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractRouterClient } from "@orpc/contract";

export type CommentViaRpcClient = ContractRouterClient<typeof contract>;

export type CreateCommentViaRpcClientOptions = {
	apiBaseUrl?: string;
	credentials?: RequestCredentials;
	fetch?: typeof fetch;
};

/**
 * Sends the app's UI language (`<html lang>`, set by the app's i18n) as `Accept-Language`, so the API writes the
 * fixed DM texts of a saved rule in the creator's language. A CORS-safelisted header: no preflight change.
 */
const withAppLanguage = (request: Request) => {
	const lang = globalThis.document?.documentElement?.lang;
	if (!(lang && /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(lang))) {
		return request;
	}
	const headers = new Headers(request.headers);
	headers.set("Accept-Language", lang);
	return new Request(request, { headers });
};

export const createCommentViaRpcClient = (
	options: CreateCommentViaRpcClientOptions = {},
): CommentViaRpcClient => {
	const apiBaseUrl = trimTrailingSlash(
		options.apiBaseUrl ?? getDefaultApiBaseUrl(),
	);
	const requestFetch = options.fetch ?? fetch;
	const credentials = options.credentials ?? "include";
	const link = new RPCLink({
		fetch: (request, init) =>
			requestFetch(withAppLanguage(request), {
				...init,
				credentials,
			}),
		url: `${apiBaseUrl}/rpc`,
	});

	return createORPCClient(link);
};

export const orpc = createCommentViaRpcClient();
