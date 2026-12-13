import { createHmac } from "node:crypto";
import { afterEach, expect, test } from "bun:test";
import {
	getDefaultApiBaseUrl,
	getDefaultAppBaseUrl,
	getDefaultWebsiteBaseUrl,
} from "@commentvia/util";
import { handleRequest } from "../src/app";

// Essential flow: the Meta endpoints Meta itself calls (webhook verification, OAuth callback, data deletion) keep
// their paths and answers; a comment with a rule keyword is matched.
const api = getDefaultApiBaseUrl();
const call = (path: string, init?: RequestInit) =>
	handleRequest(new Request(`${api}${path}`, init));

afterEach(() => {
	delete process.env.META_APP_SECRET;
});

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

test("OAuth callback redirects to the app's connections page", async () => {
	const response = await call("/meta/oauth/callback?code=abc");
	expect(response.status).toBe(302);
	expect(response.headers.get("location")).toBe(
		`${getDefaultAppBaseUrl()}/connections?provider=meta`,
	);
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
