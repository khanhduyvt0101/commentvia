import { createHmac, randomBytes } from "node:crypto";
import { afterEach, expect, spyOn, test } from "bun:test";
import {
	getDefaultApiBaseUrl,
	getDefaultAppBaseUrl,
	getDefaultWebsiteBaseUrl,
} from "@commentvia/util";
import { eq } from "drizzle-orm";
import { handleRequest } from "../src/app";
import { decryptToken } from "../src/crypto";
import { db } from "../src/db/client";
import { igAccounts } from "../src/db/schema";
import { rpcClient, signUpUser } from "./support/users";

// Essential flow: the Meta endpoints Meta itself calls (webhook verification, OAuth callback, data deletion) keep
// their paths and answers; a comment with a rule keyword is matched. The Instagram connection (Instagram API with
// Instagram Login) stores an encrypted token for the signed-in user only, behind a session-bound single-use state.
const api = getDefaultApiBaseUrl();
const call = (path: string, init?: RequestInit) =>
	handleRequest(new Request(`${api}${path}`, init));

const tokenKey = randomBytes(32);
const configure = () => {
	process.env.META_APP_ID = "ig-app-id";
	process.env.META_APP_SECRET = "meta-test-secret";
	process.env.COMMENTVIA_TOKEN_KEY = tokenKey.toString("base64");
};

afterEach(() => {
	delete process.env.META_APP_ID;
	delete process.env.META_APP_SECRET;
	delete process.env.COMMENTVIA_TOKEN_KEY;
});

const SHORT_TOKEN = "IGAA-short-token-never-shown";
const LONG_TOKEN = "IGAA-long-lived-token-never-shown";

/** A fake Instagram: answers the four connection calls and records which hosts/paths were called. */
const fakeInstagram = (igUserId: string) => {
	const calls: string[] = [];
	const spy = spyOn(globalThis, "fetch").mockImplementation((async (
		input: string | URL | Request,
		init?: RequestInit,
	) => {
		const url = new URL(input instanceof Request ? input.url : String(input));
		calls.push(`${init?.method ?? "GET"} ${url.host}${url.pathname}`);
		if (url.host === "api.instagram.com") {
			const form = new URLSearchParams(String(init?.body));
			expect(form.get("client_secret")).toBe("meta-test-secret");
			expect(form.get("code")).toBe("auth-code");
			return Response.json({
				data: [{ access_token: SHORT_TOKEN, user_id: igUserId }],
			});
		}
		if (url.pathname === "/access_token") {
			expect(url.searchParams.get("access_token")).toBe(SHORT_TOKEN);
			return Response.json({
				access_token: LONG_TOKEN,
				token_type: "bearer",
				expires_in: 5184000,
			});
		}
		if (url.pathname.endsWith("/me")) {
			return Response.json({
				user_id: igUserId,
				username: "creator.shop",
				id: `scoped-${igUserId}`,
			});
		}
		if (url.pathname.endsWith("/me/subscribed_apps")) {
			expect(url.searchParams.get("subscribed_fields")).toBe(
				"comments,messages",
			);
			return Response.json({ success: true });
		}
		return Response.json({ error: { message: "unexpected" } }, { status: 500 });
	}) as typeof fetch);
	return { calls, restore: () => spy.mockRestore() };
};

const callback = (query: string, cookie?: string) =>
	call(`/meta/oauth/callback?${query}`, {
		headers: cookie ? { cookie } : {},
	});

const connectionsUrl = `${getDefaultAppBaseUrl()}/connections?provider=meta`;

test("webhook verification echoes the challenge only for the verify token", async () => {
	const ok = await call(
		"/webhooks/instagram?hub.mode=subscribe&hub.verify_token=commentvia-local&hub.challenge=12345",
	);
	expect(ok.status).toBe(200);
	expect(await ok.text()).toBe("12345");
	const bad = await call(
		"/webhooks/instagram?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345",
	);
	expect(bad.status).toBe(403);
});

test("without Instagram keys the connection is off and the callback still lands on connections", async () => {
	const user = await signUpUser();
	const payload = await rpcClient(user.cookie).metaConnection();
	expect(payload.configured).toBe(false);
	expect(payload.authorizationUrl).toBeUndefined();
	const response = await call("/meta/oauth/callback?code=abc");
	expect(response.status).toBe(302);
	expect(response.headers.get("location")).toBe(
		`${connectionsUrl}&error=not_configured`,
	);
});

test("callback stores an encrypted account for the signed-in user; the token never leaves the server", async () => {
	configure();
	const user = await signUpUser();
	const client = rpcClient(user.cookie);
	const connect = await client.metaConnection();
	expect(connect.configured).toBe(true);
	const authorize = new URL(String(connect.authorizationUrl));
	expect(authorize.origin + authorize.pathname).toBe(
		"https://www.instagram.com/oauth/authorize",
	);
	expect(authorize.searchParams.get("client_id")).toBe("ig-app-id");
	expect(authorize.searchParams.get("state")).toBe(connect.state);
	expect(authorize.searchParams.get("redirect_uri")).toBe(
		`${api}/meta/oauth/callback`,
	);
	expect(authorize.searchParams.get("scope")).toBe(
		"instagram_business_basic,instagram_business_manage_comments,instagram_business_manage_messages",
	);

	const igUserId = `1784${Date.now()}`;
	const instagram = fakeInstagram(igUserId);
	try {
		const response = await callback(
			`code=auth-code&state=${encodeURIComponent(connect.state)}`,
			user.cookie,
		);
		expect(response.status).toBe(302);
		expect(response.headers.get("location")).toBe(connectionsUrl);
		const leaked = `${response.headers.get("location")}${await response.text()}`;
		expect(leaked).not.toContain(SHORT_TOKEN);
		expect(leaked).not.toContain(LONG_TOKEN);
		expect(instagram.calls).toEqual([
			"POST api.instagram.com/oauth/access_token",
			"GET graph.instagram.com/access_token",
			"GET graph.instagram.com/v24.0/me",
			"POST graph.instagram.com/v24.0/me/subscribed_apps",
		]);
	} finally {
		instagram.restore();
	}

	const [row] = await db
		.select()
		.from(igAccounts)
		.where(eq(igAccounts.igUserId, igUserId));
	expect(row?.userId).toBe(user.id);
	expect(row?.username).toBe("creator.shop");
	expect(row?.status).toBe("connected");
	expect(row?.accessTokenEnc).not.toContain(LONG_TOKEN);
	expect(decryptToken(String(row?.accessTokenEnc), tokenKey)).toBe(LONG_TOKEN);
	const days = ((row?.tokenExpiresAt?.getTime() ?? 0) - Date.now()) / 86400000;
	expect(Math.round(days)).toBe(60);

	const listed = await client.connections.list();
	expect(listed.configured).toBe(true);
	expect(listed.accounts.map((a) => a.igUserId)).toEqual([igUserId]);
	expect(JSON.stringify(listed)).not.toContain(LONG_TOKEN);
	expect(JSON.stringify(listed)).not.toContain("v1:");
	const other = await signUpUser();
	expect((await rpcClient(other.cookie).connections.list()).accounts).toEqual(
		[],
	);

	// The state is single use.
	const replay = await callback(
		`code=auth-code&state=${encodeURIComponent(connect.state)}`,
		user.cookie,
	);
	expect(replay.headers.get("location")).toBe(
		`${connectionsUrl}&error=invalid_state`,
	);
});

test("a foreign, unknown or signed-out state is rejected before any Instagram call", async () => {
	configure();
	const a = await signUpUser();
	const b = await signUpUser();
	const stateOfB = (await rpcClient(b.cookie).metaConnection()).state;
	const instagram = fakeInstagram("never");
	try {
		const foreign = await callback(
			`code=auth-code&state=${encodeURIComponent(stateOfB)}`,
			a.cookie,
		);
		expect(foreign.headers.get("location")).toBe(
			`${connectionsUrl}&error=invalid_state`,
		);
		// B's state was consumed by the failed attempt, so it cannot be replayed either.
		const replayByB = await callback(
			`code=auth-code&state=${encodeURIComponent(stateOfB)}`,
			b.cookie,
		);
		expect(replayByB.headers.get("location")).toBe(
			`${connectionsUrl}&error=invalid_state`,
		);
		const unknown = await callback("code=auth-code&state=made-up", a.cookie);
		expect(unknown.headers.get("location")).toBe(
			`${connectionsUrl}&error=invalid_state`,
		);
		const stateOfA = (await rpcClient(a.cookie).metaConnection()).state;
		const signedOut = await callback(
			`code=auth-code&state=${encodeURIComponent(stateOfA)}`,
		);
		expect(signedOut.headers.get("location")).toBe(
			`${connectionsUrl}&error=signed_out`,
		);
		const denied = await callback("error=access_denied", a.cookie);
		expect(denied.headers.get("location")).toBe(
			`${connectionsUrl}&error=denied`,
		);
		expect(instagram.calls).toEqual([]);
	} finally {
		instagram.restore();
	}
	const rows = await db
		.select()
		.from(igAccounts)
		.where(eq(igAccounts.igUserId, "never"));
	expect(rows).toEqual([]);
});

test("data deletion removes the Instagram account it names", async () => {
	configure();
	const user = await signUpUser();
	const igUserId = `1785${Date.now()}`;
	const { state } = await rpcClient(user.cookie).metaConnection();
	const instagram = fakeInstagram(igUserId);
	try {
		await callback(
			`code=auth-code&state=${encodeURIComponent(state)}`,
			user.cookie,
		);
	} finally {
		instagram.restore();
	}
	const payload = Buffer.from(
		JSON.stringify({ algorithm: "HMAC-SHA256", user_id: `scoped-${igUserId}` }),
	).toString("base64url");
	const signature = createHmac("sha256", "meta-test-secret")
		.update(payload)
		.digest("base64url");
	const body = new FormData();
	body.set("signed_request", `${signature}.${payload}`);
	const response = await call("/meta/data-deletion", { method: "POST", body });
	expect(
		((await response.json()) as { confirmation_code: string })
			.confirmation_code,
	).toBe(`meta-delete-scoped-${igUserId}`);
	const rows = await db
		.select()
		.from(igAccounts)
		.where(eq(igAccounts.igUserId, igUserId));
	expect(rows).toEqual([]);
});

test("data deletion confirms a signed request and ignores a tampered one", async () => {
	process.env.META_APP_SECRET = "meta-test-secret";
	const payload = Buffer.from(
		JSON.stringify({ algorithm: "HMAC-SHA256", user_id: "42" }),
	).toString("base64url");
	const signature = createHmac("sha256", "meta-test-secret")
		.update(payload)
		.digest("base64url");
	const form = (signed: string) => {
		const body = new FormData();
		body.set("signed_request", signed);
		return { method: "POST", body };
	};
	const signed = (await (
		await call("/meta/data-deletion", form(`${signature}.${payload}`))
	).json()) as {
		confirmation_code: string;
		url: string;
	};
	expect(signed.confirmation_code).toBe("meta-delete-42");
	expect(signed.url).toBe(
		`${getDefaultWebsiteBaseUrl()}/en/data-deletion?code=meta-delete-42`,
	);
	const tampered = (await (
		await call("/meta/data-deletion", form(`x${signature}.${payload}`))
	).json()) as {
		confirmation_code: string;
	};
	expect(tampered.confirmation_code).not.toBe("meta-delete-42");
});

test("requirements name the callback and deletion URLs", async () => {
	const body = (await (await call("/meta/requirements")).json()) as Record<
		string,
		unknown
	>;
	expect(body.oAuthCallbackUrl).toBe(`${api}/meta/oauth/callback`);
	expect(body.dataDeletionUrl).toBe(
		`${getDefaultWebsiteBaseUrl()}/en/data-deletion`,
	);
});

test("a comment with the keyword matches the demo rule (no token: reply skipped)", async () => {
	const response = await call("/webhooks/instagram/test", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({
			commentId: "c1",
			mediaId: "m1",
			username: "viewer",
			text: "OUTFIT please",
			receivedAt: new Date().toISOString(),
		}),
	});
	expect(await response.json()).toMatchObject({
		status: "skipped",
		ruleId: "rule_outfit",
	});
});

test("the demo webhook answers 400 on a bad event and does not exist in production", async () => {
	const bad = await call("/webhooks/instagram/test", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: "{}",
	});
	expect(bad.status).toBe(400);

	// In production it would let anyone make the page send private replies with the demo rule.
	const script = `
		const { handleRequest } = await import("./src/app");
		const response = await handleRequest(new Request("https://api.commentvia.com/webhooks/instagram/test", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ commentId: "c1", mediaId: "m1", username: "v", text: "outfit", receivedAt: new Date().toISOString() }),
		}));
		console.log(response.status);
		process.exit(0);`;
	const child = Bun.spawnSync([process.execPath, "-e", script], {
		cwd: `${import.meta.dir}/..`,
		env: { ...process.env, COMMENTVIA_LOCAL: "false" },
		stdout: "pipe",
		stderr: "pipe",
	});
	expect(child.stdout.toString().trim()).toBe("404");
});
