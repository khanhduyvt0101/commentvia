import { expect, test } from "bun:test";
import { getDefaultApiBaseUrl, getDefaultAppBaseUrl } from "@commentvia/util";
import { handleRequest } from "../src/app";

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

test("production sign-up is invite-only", () => {
	const script = `
		const { auth } = await import("./src/auth");
		const out = [];
		for (const email of ["stranger-${crypto.randomUUID()}@example.com", "khanhduyvt0101@gmail.com"]) {
			try { await auth.api.signUpEmail({ body: { email, password: "correct-horse-battery", name: "x" } }); out.push("ok"); }
			catch (error) { out.push(error?.status ?? String(error)); }
		}
		console.log(out.join(" "));
		process.exit(0);`;
	const child = Bun.spawnSync([process.execPath, "-e", script], {
		cwd: `${import.meta.dir}/..`,
		env: { ...process.env, COMMENTVIA_LOCAL: "false" },
		stdout: "pipe",
		stderr: "pipe",
	});
	expect(child.stdout.toString().trim()).toBe("FORBIDDEN ok");
});
