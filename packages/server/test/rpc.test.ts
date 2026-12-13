import { expect, test } from "bun:test";
import { createCommentViaRpcClient } from "@commentvia/api-client/orpc";
import { getDefaultApiBaseUrl } from "@commentvia/util";
import { handleRequest } from "../src/app";

// Essential flow: the app's oRPC client calls the API router at /rpc; bad input is refused with 400.
const client = createCommentViaRpcClient({
	apiBaseUrl: getDefaultApiBaseUrl(),
	fetch: ((input: Request, init?: RequestInit) =>
		handleRequest(new Request(input, init))) as typeof fetch,
});

test("health, dashboard and rules answer through the client", async () => {
	expect((await client.health()).service).toBe("commentvia-api");
	const dashboard = await client.dashboard({ range: "7d" });
	expect(dashboard.range).toBe("7d");
	expect(dashboard.rules.length).toBeGreaterThan(0);
	const rules = await client.rules();
	expect(rules.map((rule) => rule.id).sort()).toEqual(
		dashboard.rules.map((rule) => rule.id).sort(),
	);
});

test("platform readiness keeps the OAuth callback paths", async () => {
	const readiness = await client.platformReadiness();
	const api = getDefaultApiBaseUrl();
	expect(readiness.google.redirectUri).toBe(`${api}/api/auth/callback/google`);
	expect(readiness.meta.authRedirectUri).toBe(
		`${api}/api/auth/callback/facebook`,
	);
	expect(readiness.meta.connectionRedirectUri).toBe(
		`${api}/meta/oauth/callback`,
	);
	expect(readiness.google.enabled).toBe(false);
	expect(readiness.meta.enabled).toBe(false);
});

test("bad input is a 400", async () => {
	const error = await client
		.dashboard({ range: "1y" as "7d" })
		.then(() => undefined)
		.catch((caught: { status?: number }) => caught);
	expect(error?.status).toBe(400);
});
