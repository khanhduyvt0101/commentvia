import { expect, test } from "bun:test";
import { getDefaultApiBaseUrl, getDefaultAppBaseUrl } from "@commentvia/util";
import { handleRequest } from "../src/app";
import { assertCanCreateAccount } from "../src/auth";

// Essential flow: sign-in. Email sign-up creates a session the API recognises through its cookie, the browser app's
// origin gets credentialed CORS, and production stays invite-only.
const api = getDefaultApiBaseUrl();
const app = getDefaultAppBaseUrl();

test("email sign-up returns a commentvia session cookie that get-session accepts", async () => {
	const email = `user-${crypto.randomUUID()}@example.com`;
	const signUp = await handleRequest(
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
	expect(signUp.status).toBe(200);
	expect(signUp.headers.get("access-control-allow-origin")).toBe(app);
	expect(signUp.headers.get("access-control-allow-credentials")).toBe("true");
	const cookie = signUp.headers
		.getSetCookie()
		.find((c) => c.startsWith("commentvia.session_token="));
	expect(cookie).toBeDefined();

	const session = await handleRequest(
		new Request(`${api}/api/auth/get-session`, {
			headers: { cookie: String(cookie).split(";")[0] ?? "", origin: app },
		}),
	);
	expect(session.status).toBe(200);
	expect(
		((await session.json()) as { user: { email: string } }).user.email,
	).toBe(email);
});

test("auth preflight from the app origin is 204 with CORS; other origins get none", async () => {
	const ok = await handleRequest(
		new Request(`${api}/api/auth/get-session`, {
			method: "OPTIONS",
			headers: { origin: app },
		}),
	);
	expect(ok.status).toBe(204);
	expect(ok.headers.get("access-control-allow-origin")).toBe(app);
	const other = await handleRequest(
		new Request(`${api}/api/auth/get-session`, {
			method: "OPTIONS",
			headers: { origin: "https://evil.example" },
		}),
	);
	expect(other.headers.get("access-control-allow-origin")).toBeNull();
});

test("production sign-up is invite-only and needs a verified or host-created invited email", () => {
	// Email sign-up over HTTP proves nothing about the address, so in production even the invited email is refused
	// there (anyone could claim it first); the host command `create-owner` may create it.
	const script = `
		const { auth, createAccountOnHost } = await import("./src/auth");
		const out = [];
		const attempt = async (fn) => { try { await fn(); out.push("ok"); } catch (error) { out.push(error?.status ?? String(error)); } };
		const body = (email) => ({ email, password: "correct-horse-battery", name: "x" });
		await attempt(() => auth.api.signUpEmail({ body: body("stranger-${crypto.randomUUID()}@example.com") }));
		await attempt(() => auth.api.signUpEmail({ body: body("khanhduyvt0101@gmail.com") }));
		await attempt(() => createAccountOnHost(body("stranger-${crypto.randomUUID()}@example.com")));
		await attempt(() => createAccountOnHost(body("KhanhDuyVT0101@gmail.com")));
		console.log(out.join(" "));
		process.exit(0);`;
	const child = Bun.spawnSync([process.execPath, "-e", script], {
		cwd: `${import.meta.dir}/..`,
		env: { ...process.env, COMMENTVIA_LOCAL: "false" },
		stdout: "pipe",
		stderr: "pipe",
	});
	expect(child.stdout.toString().trim()).toBe(
		"FORBIDDEN FORBIDDEN FORBIDDEN ok",
	);
});

test("production account rule: invited email verified by the provider or created on the host", () => {
	const owner = "khanhduyvt0101@gmail.com";
	const allowed = (
		user: { email: string; emailVerified?: boolean },
		onHost = false,
	) => {
		try {
			assertCanCreateAccount(user, true, onHost);
			return true;
		} catch {
			return false;
		}
	};
	expect(allowed({ email: owner, emailVerified: true })).toBe(true);
	expect(
		allowed({ email: ` ${owner.toUpperCase()} `, emailVerified: true }),
	).toBe(true);
	expect(allowed({ email: owner, emailVerified: false })).toBe(false);
	expect(allowed({ email: owner }, true)).toBe(true);
	expect(allowed({ email: "someone@example.com", emailVerified: true })).toBe(
		false,
	);
	expect(allowed({ email: "someone@example.com" }, true)).toBe(false);
	// Outside production anyone may sign up (local development and tests).
	expect(() =>
		assertCanCreateAccount({ email: "x@example.com" }, false),
	).not.toThrow();
});
