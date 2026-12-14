import { createCommentViaRpcClient } from "@commentvia/api-client/orpc";
import { getDefaultApiBaseUrl, getDefaultAppBaseUrl } from "@commentvia/util";
import { handleRequest } from "../../src/app";

const api = getDefaultApiBaseUrl();
const app = getDefaultAppBaseUrl();

/** Signs up a fresh email user in-process; returns its id and the `cookie` header value of its session. */
export const signUpUser = async () => {
	const email = `user-${crypto.randomUUID()}@example.com`;
	const response = await handleRequest(
		new Request(`${api}/api/auth/sign-up/email`, {
			method: "POST",
			headers: { "content-type": "application/json", origin: app },
			body: JSON.stringify({
				email,
				password: "correct-horse-battery",
				name: "Test User",
			}),
		}),
	);
	const cookie = (
		response.headers
			.getSetCookie()
			.find((c) => c.startsWith("commentvia.session_token=")) ?? ""
	).split(";")[0];
	const body = (await response.json()) as { user: { id: string } };
	if (!(cookie && body.user?.id)) {
		throw new Error(`sign-up failed (${response.status})`);
	}
	return { id: body.user.id, cookie };
};

/** The app's oRPC client wired to the in-process handler, sending `cookie` when given (like the browser does). */
export const rpcClient = (cookie?: string) =>
	createCommentViaRpcClient({
		apiBaseUrl: api,
		fetch: ((input: Request, init?: RequestInit) => {
			const request = new Request(input, init);
			if (cookie) {
				request.headers.set("cookie", cookie);
			}
			return handleRequest(request);
		}) as typeof fetch,
	});
