import { expect, test } from "bun:test";
import { createCommentViaRpcClient } from "@commentvia/api-client/orpc";
import { createCommentViaUrls } from "@commentvia/api-client/urls";

// Essential flow: the app calls the API's /rpc with the session cookie (credentials: include) and links to its own
// auth pages.
test("procedures go to <api>/rpc with credentials", async () => {
	const calls: { url: string; credentials?: RequestCredentials }[] = [];
	const client = createCommentViaRpcClient({
		apiBaseUrl: "https://api.example.com/",
		fetch: (async (input: Request, init?: RequestInit) => {
			calls.push({ url: input.url, credentials: init?.credentials });
			return Response.json({
				json: { ok: true, service: "commentvia-api", now: "x" },
			});
		}) as typeof fetch,
	});
	await client.health();
	expect(calls).toEqual([
		{ url: "https://api.example.com/rpc/health", credentials: "include" },
	]);
});

test("app URLs keep the auth paths", () => {
	expect(createCommentViaUrls("https://app.example.com/")).toEqual({
		app: "https://app.example.com",
		signIn: "https://app.example.com/auth/sign-in",
		signUp: "https://app.example.com/auth/sign-up",
	});
});
