import { expect, test } from "bun:test";
import {
	type AuthPageClient,
	authErrorMessage,
	checkSignIn,
	checkSignUp,
	parseAuthView,
	requestReset,
	resetTokenFrom,
	resetWithToken,
	safeRedirectTo,
	signInWithEmail,
	signUpWithEmail,
} from "@/lib/auth-flow";

// Essential flow: sign-in, sign-up and password reset against the better-auth 1.7 client (own forms since
// better-auth-ui was dropped). A fake client records the calls; the server's answers are the shapes 1.7 returns.

const ok = <T>(data: T) => Promise.resolve({ data, error: null });
const fail = (code: string, message = code) =>
	Promise.resolve({ data: null, error: { code, message, status: 401 } });

const fakeClient = (overrides: Partial<Record<string, unknown>> = {}) => {
	const calls: { name: string; body: unknown }[] = [];
	const record =
		(name: string, answer: () => Promise<unknown>) => (body?: unknown) => {
			calls.push({ name, body });
			return answer();
		};
	const client = {
		requestPasswordReset: record(
			"requestPasswordReset",
			(overrides.requestPasswordReset as () => Promise<unknown>) ??
				(() => ok({ status: true })),
		),
		resetPassword: record(
			"resetPassword",
			(overrides.resetPassword as () => Promise<unknown>) ??
				(() => ok({ status: true })),
		),
		signIn: {
			email: record(
				"signIn.email",
				(overrides.signInEmail as () => Promise<unknown>) ??
					(() => ok({ token: "t" })),
			),
			social: record("signIn.social", () => ok({ url: "x" })),
		},
		signOut: record("signOut", () => ok({ success: true })),
		signUp: {
			email: record(
				"signUp.email",
				(overrides.signUpEmail as () => Promise<unknown>) ??
					(() => ok({ token: "t" })),
			),
		},
	} as unknown as AuthPageClient;
	return { calls, client };
};

const translate = (key: string) => `[${key}]`;
const known = new Set(["INVALID_EMAIL_OR_PASSWORD", "INVITE_ONLY"]);

test("sign-in posts the trimmed email and goes to the redirect target", async () => {
	const { calls, client } = fakeClient();
	const outcome = await signInWithEmail(
		client,
		{ email: " a@b.co ", password: "pw" },
		"/rules",
	);
	expect(calls).toEqual([
		{ name: "signIn.email", body: { email: "a@b.co", password: "pw" } },
	]);
	expect(outcome).toEqual({ ok: true, next: "/rules" });
});

test("a wrong password shows the translated server error", async () => {
	const { client } = fakeClient({
		signInEmail: () => fail("INVALID_EMAIL_OR_PASSWORD"),
	});
	const outcome = await signInWithEmail(
		client,
		{ email: "a@b.co", password: "nope" },
		"/",
	);
	expect(outcome.ok).toBe(false);
	if (!outcome.ok) {
		expect(authErrorMessage(outcome.error, translate, known)).toBe(
			"[INVALID_EMAIL_OR_PASSWORD]",
		);
	}
	expect(authErrorMessage({ message: "Boom" }, translate, known)).toBe("Boom");
	expect(authErrorMessage(null, translate, known)).toBe("[REQUEST_FAILED]");
});

test("sign-up signs in when a session comes back, else sends to sign-in with the email notice", async () => {
	const { calls, client } = fakeClient();
	const values = { name: " Ann ", email: "a@b.co", password: "longpassword" };
	expect(
		await signUpWithEmail(client, values, "/", "https://app.example.com"),
	).toEqual({ ok: true, next: "/" });
	expect(calls[0]).toEqual({
		name: "signUp.email",
		body: {
			callbackURL: "https://app.example.com/",
			email: "a@b.co",
			name: "Ann",
			password: "longpassword",
		},
	});

	const pending = fakeClient({ signUpEmail: () => ok({ token: null }) });
	expect(
		await signUpWithEmail(
			pending.client,
			values,
			"/",
			"https://app.example.com",
		),
	).toEqual({ ok: true, next: "/auth/sign-in", notice: "SIGN_UP_EMAIL" });

	const closed = fakeClient({ signUpEmail: () => fail("INVITE_ONLY") });
	const outcome = await signUpWithEmail(
		closed.client,
		values,
		"/",
		"https://app.example.com",
	);
	expect(outcome.ok).toBe(false);
});

test("password reset: link back to the app's reset page, then the token sets the new password", async () => {
	const { calls, client } = fakeClient();
	expect(
		await requestReset(client, "a@b.co ", "https://app.example.com"),
	).toEqual({
		ok: true,
		next: "/auth/sign-in",
		notice: "FORGOT_PASSWORD_EMAIL",
	});
	expect(calls[0]).toEqual({
		name: "requestPasswordReset",
		body: {
			email: "a@b.co",
			redirectTo: "https://app.example.com/auth/reset-password",
		},
	});

	expect(resetTokenFrom("?token=abc")).toBe("abc");
	expect(resetTokenFrom("?error=INVALID_TOKEN")).toBeNull();
	expect(resetTokenFrom("?token=INVALID_TOKEN")).toBeNull();

	expect(await resetWithToken(client, "newpassword", "abc")).toEqual({
		ok: true,
		next: "/auth/sign-in",
		notice: "RESET_PASSWORD_SUCCESS",
	});
	expect(calls[1]).toEqual({
		name: "resetPassword",
		body: { newPassword: "newpassword", token: "abc" },
	});
});

test("views, redirect targets and field checks", () => {
	expect(parseAuthView(undefined)).toBe("sign-in");
	expect(parseAuthView("reset-password")).toBe("reset-password");
	expect(parseAuthView("nope")).toBe("sign-in");

	expect(safeRedirectTo("/rules?x=1")).toBe("/rules?x=1");
	expect(safeRedirectTo("//evil.example")).toBe("/");
	expect(safeRedirectTo("/\\evil.example")).toBe("/");
	expect(safeRedirectTo("https://evil.example")).toBe("/");
	expect(safeRedirectTo(null)).toBe("/");

	expect(checkSignIn({ email: "", password: "" })).toEqual({
		email: "EMAIL_REQUIRED",
		password: "PASSWORD_REQUIRED",
	});
	expect(checkSignIn({ email: "nope", password: "x" })).toEqual({
		email: "INVALID_EMAIL",
	});
	expect(checkSignUp({ name: " ", email: "a@b.co", password: "x" })).toEqual({
		name: "IS_REQUIRED",
	});
});
