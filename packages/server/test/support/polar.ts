/** Polar fakes for the billing tests: signed webhook deliveries, subscription payloads and a fake Polar API. */
import { randomBytes } from "node:crypto";
import { spyOn } from "bun:test";
import { getDefaultApiBaseUrl } from "@commentvia/util";
import { handleRequest } from "../../src/app";
import { signPolarPayload } from "../../src/polar-webhook";
import { rpcClient } from "./users";

const api = getDefaultApiBaseUrl();
export const SECRET = `whsec_${randomBytes(24).toString("base64")}`;
export const otherSecret = () => `whsec_${randomBytes(24).toString("base64")}`;
const MONTHLY = "fc0fac04-ffe4-42fd-a805-b66bdca80959"; // sandbox pro_monthly
export const DAY = 86_400_000;

/** Env the billing tests set; cleared after each test. */
export const clearBillingEnv = () => {
	for (const key of [
		"POLAR_ACCESS_TOKEN",
		"POLAR_WEBHOOK_SECRET",
		"OWNER_EMAIL",
		"META_APP_ID",
		"META_APP_SECRET",
		"COMMENTVIA_TOKEN_KEY",
	]) {
		delete process.env[key];
	}
};

let seq = 0;
export const polarWebhook = (
	body: unknown,
	options: {
		id?: string;
		at?: number;
		secret?: string;
		signature?: string;
	} = {},
) => {
	seq += 1;
	const raw = JSON.stringify(body);
	const id = options.id ?? `msg_${Date.now()}_${seq}`;
	const timestamp = String(Math.floor((options.at ?? Date.now()) / 1000));
	return handleRequest(
		new Request(`${api}/webhooks/polar`, {
			method: "POST",
			headers: {
				"content-type": "application/json",
				"webhook-id": id,
				"webhook-timestamp": timestamp,
				"webhook-signature":
					options.signature ??
					signPolarPayload(options.secret ?? SECRET, id, timestamp, raw),
			},
			body: raw,
		}),
	);
};

export const subscriptionEvent = (
	type: string,
	userId: string,
	overrides: Record<string, unknown> = {},
) => ({
	type,
	timestamp: new Date().toISOString(),
	data: {
		id: `sub_${userId}`,
		status: "active",
		current_period_end: new Date(Date.now() + 30 * DAY).toISOString(),
		cancel_at_period_end: false,
		amount: 1500,
		currency: "usd",
		product_id: MONTHLY,
		customer_id: `cus_${userId}`,
		customer: {
			id: `cus_${userId}`,
			external_id: userId,
			email: "buyer@example.com",
		},
		metadata: { plan: "pro_monthly", user_id: userId },
		...overrides,
	},
});

export const reasonOf = async (cookie: string) =>
	(await rpcClient(cookie).account.get()).entitlements.reason;

/** A fake Polar API: records each call (path, headers, JSON body) and answers `status`. */
export const fakePolar = (status = 201) => {
	const calls: {
		path: string;
		headers: Headers;
		body: Record<string, unknown>;
	}[] = [];
	const spy = spyOn(globalThis, "fetch").mockImplementation((async (
		input: string | URL | Request,
		init?: RequestInit,
	) => {
		const url = new URL(input instanceof Request ? input.url : String(input));
		calls.push({
			path: `${url.host}${url.pathname}`,
			headers: new Headers(init?.headers),
			body: JSON.parse(String(init?.body ?? "{}")),
		});
		if (status >= 300) return Response.json({ detail: "nope" }, { status });
		return Response.json(
			url.pathname.endsWith("/customer-sessions/")
				? { customer_portal_url: "https://polar.test/portal/abc" }
				: { url: "https://polar.test/checkout/abc" },
			{ status },
		);
	}) as typeof fetch);
	return { calls, restore: () => spy.mockRestore() };
};
