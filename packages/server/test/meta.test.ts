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
import * as metaModule from "../src/meta";
import { getMetaConfig } from "../src/meta";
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

/** A Meta `signed_request` for `user_id`, signed with `secret` (HMAC-SHA256 over the base64url payload). */
const signedRequest = (
	payload: Record<string, unknown>,
	secret = "meta-test-secret",
) => {
	const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
	const signature = createHmac("sha256", secret)
		.update(encoded)
		.digest("base64url");
	return `${signature}.${encoded}`;
};

const postForm = (path: string, signed: string) => {
	const body = new FormData();
	body.set("signed_request", signed);
	return call(path, { method: "POST", body });
};

/** Connects a fresh Instagram account for a new user through the real callback (fake Instagram). */
const connectedAccount = async () => {
	configure();
	const user = await signUpUser();
	const igUserId = `1785${Date.now()}${Math.floor(Math.random() * 1000)}`;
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
	return { user, igUserId };
};

const accountRows = (igUserId: string) =>
	db.select().from(igAccounts).where(eq(igAccounts.igUserId, igUserId));

test("data deletion removes the Instagram account it names and answers an unguessable code", async () => {
	const { igUserId } = await connectedAccount();
	const response = await postForm(
		"/meta/data-deletion",
		signedRequest({ algorithm: "HMAC-SHA256", user_id: `scoped-${igUserId}` }),
	);
	expect(response.status).toBe(200);
	const body = (await response.json()) as {
		confirmation_code: string;
		url: string;
	};
	expect(body.confirmation_code).toMatch(/^del_[0-9a-f]{32}$/);
	expect(body.confirmation_code).not.toContain(igUserId);
	expect(body.url).toBe(
		`${getDefaultWebsiteBaseUrl()}/en/data-deletion?code=${body.confirmation_code}`,
	);
	expect(await accountRows(igUserId)).toEqual([]);

	// JSON bodies work too, and every request gets a new code.
	const again = (await (
		await call("/meta/data-deletion", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				signed_request: signedRequest({ user_id: igUserId }),
			}),
		})
	).json()) as { confirmation_code: string };
	expect(again.confirmation_code).toMatch(/^del_[0-9a-f]{32}$/);
	expect(again.confirmation_code).not.toBe(body.confirmation_code);
});

test("signed_request callbacks: 503 without secret, 400 bad input (never 500), 403 bad signature, nothing deleted", async () => {
	for (const path of ["/meta/data-deletion", "/meta/deauthorize"]) {
		delete process.env.META_APP_SECRET;
		expect(
			(await postForm(path, signedRequest({ user_id: "42" }))).status,
		).toBe(503);
	}
	const { igUserId } = await connectedAccount();
	for (const path of ["/meta/data-deletion", "/meta/deauthorize"]) {
		expect((await call(path, { method: "POST" })).status).toBe(400);
		expect((await call(path)).status).toBe(400);
		expect(
			(
				await call(path, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: "{not json",
				})
			).status,
		).toBe(400);
		expect((await postForm(path, "no-dot")).status).toBe(400);
		expect(
			(await postForm(path, signedRequest({ algorithm: "HMAC-SHA256" })))
				.status,
		).toBe(400);
		expect(
			(
				await postForm(
					path,
					signedRequest({ algorithm: "MD5", user_id: igUserId }),
				)
			).status,
		).toBe(400);
		const tampered = await postForm(
			path,
			signedRequest({ user_id: igUserId }, "another-secret"),
		);
		expect(tampered.status).toBe(403);
	}
	const [row] = await accountRows(igUserId);
	expect(row?.status).toBe("connected");
});

test("deauthorize marks the Instagram account disconnected and removes its token; the row stays with its owner", async () => {
	const { user, igUserId } = await connectedAccount();
	const [before] = await accountRows(igUserId);
	expect(before?.accessTokenEnc).not.toBe("");
	const response = await postForm(
		"/meta/deauthorize",
		signedRequest({ algorithm: "HMAC-SHA256", user_id: igUserId }),
	);
	expect(response.status).toBe(200);
	expect(await response.json()).toEqual({ ok: true });
	const [after] = await accountRows(igUserId);
	expect(after?.status).toBe("disconnected");
	expect(after?.accessTokenEnc).toBe("");
	expect(after?.tokenExpiresAt).toBeNull();
	expect(after?.userId).toBe(user.id);
	// The app shows it as disconnected (no token in the answer).
	const { accounts } = await rpcClient(user.cookie).connections.list();
	expect(accounts.find((a) => a.igUserId === igUserId)?.status).toBe(
		"disconnected",
	);
});

test("Instagram keys never fall back to the Facebook sign-in keys", async () => {
	process.env.FACEBOOK_CLIENT_ID = "fb-id";
	process.env.FACEBOOK_CLIENT_SECRET = "fb-secret";
	try {
		expect(getMetaConfig()).toMatchObject({ appId: "", appSecret: "" });
		// A request signed with the Facebook secret is not accepted as Meta's: the callback is off (503).
		const response = await postForm(
			"/meta/data-deletion",
			signedRequest({ user_id: "42" }, "fb-secret"),
		);
		expect(response.status).toBe(503);
	} finally {
		delete process.env.FACEBOOK_CLIENT_ID;
		delete process.env.FACEBOOK_CLIENT_SECRET;
	}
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

test("a comment with the keyword matches the demo rule; the old graph.facebook.com send path is gone", async () => {
	expect("sendPrivateReply" in metaModule).toBe(false);
	process.env.META_PAGE_ACCESS_TOKEN = "page-token";
	const fetchSpy = spyOn(globalThis, "fetch");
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
	// Nothing is sent, even with the old page token in env.
	expect(fetchSpy).not.toHaveBeenCalled();
	fetchSpy.mockRestore();
	delete process.env.META_PAGE_ACCESS_TOKEN;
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
