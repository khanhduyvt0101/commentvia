/**
 * The auth pages' logic without React: which view a path names, where to go after signing in, field checks and the
 * calls to the better-auth client. The forms in `components/auth-forms.tsx` only render this and show the result.
 */
import type en from "@/locales/en/translation.json";

export type AuthUiKey = keyof (typeof en)["authUi"];

export const authViews = [
	"sign-in",
	"sign-up",
	"forgot-password",
	"reset-password",
	"sign-out",
] as const;

export type AuthView = (typeof authViews)[number];

export const parseAuthView = (param: string | undefined): AuthView =>
	authViews.find((view) => view === param) ?? "sign-in";

export const authPath = (view: AuthView, search = "") =>
	`/auth/${view}${search}`;

/** Only same-app paths: `//host` and `/\host` would leave the app. */
export const safeRedirectTo = (value: string | null | undefined) =>
	value?.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
		? value
		: "/";

/** The server's error code as a translated key when there is one, else its message, else a generic failure. */
export const authErrorMessage = (
	error: { code?: string; message?: string } | null | undefined,
	translate: (key: AuthUiKey) => string,
	known: ReadonlySet<string>,
) => {
	if (error?.code && known.has(error.code)) {
		return translate(error.code as AuthUiKey);
	}

	return error?.message || translate("REQUEST_FAILED");
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldErrors<Field extends string> = Partial<
	Record<Field, AuthUiKey>
>;

export const checkEmail = (email: string): AuthUiKey | undefined => {
	if (!email.trim()) {
		return "EMAIL_REQUIRED";
	}

	return emailPattern.test(email.trim()) ? undefined : "INVALID_EMAIL";
};

export const checkSignIn = (values: { email: string; password: string }) => {
	const errors: FieldErrors<"email" | "password"> = {};
	const email = checkEmail(values.email);
	if (email) {
		errors.email = email;
	}
	if (!values.password) {
		errors.password = "PASSWORD_REQUIRED";
	}
	return errors;
};

export const checkSignUp = (values: {
	name: string;
	email: string;
	password: string;
}) => {
	const errors: FieldErrors<"name" | "email" | "password"> =
		checkSignIn(values);
	if (!values.name.trim()) {
		errors.name = "IS_REQUIRED";
	}
	return errors;
};

export const checkNewPassword = (password: string): AuthUiKey | undefined =>
	password ? undefined : "NEW_PASSWORD_REQUIRED";

type AuthError = { code?: string; message?: string; status?: number };
type AuthResult<T = unknown> = { data: T | null; error: AuthError | null };

/** The slice of the better-auth 1.7 client the auth pages use (lets the tests pass a fake). */
export type AuthPageClient = {
	signIn: {
		email: (body: {
			email: string;
			password: string;
			rememberMe?: boolean;
		}) => Promise<AuthResult>;
		social: (body: {
			provider: string;
			callbackURL: string;
			scopes?: string[];
		}) => Promise<AuthResult>;
	};
	signUp: {
		email: (body: {
			name: string;
			email: string;
			password: string;
			callbackURL?: string;
		}) => Promise<AuthResult<{ token?: string | null } | null>>;
	};
	requestPasswordReset: (body: {
		email: string;
		redirectTo: string;
	}) => Promise<AuthResult>;
	resetPassword: (body: {
		newPassword: string;
		token: string;
	}) => Promise<AuthResult>;
	signOut: () => Promise<unknown>;
};

export type FlowOutcome =
	| { ok: true; next: string; notice?: AuthUiKey }
	| { ok: false; error: AuthError };

const failed = (error: AuthError | null): FlowOutcome => ({
	ok: false,
	error: error ?? {},
});

export const signInWithEmail = async (
	client: AuthPageClient,
	values: { email: string; password: string },
	redirectTo: string,
): Promise<FlowOutcome> => {
	const { error } = await client.signIn.email({
		email: values.email.trim(),
		password: values.password,
	});
	return error ? failed(error) : { ok: true, next: redirectTo };
};

/** Signed in right away when the server returns a session token; otherwise the account waits for its email check. */
export const signUpWithEmail = async (
	client: AuthPageClient,
	values: { name: string; email: string; password: string },
	redirectTo: string,
	appOrigin: string,
): Promise<FlowOutcome> => {
	const { data, error } = await client.signUp.email({
		name: values.name.trim(),
		email: values.email.trim(),
		password: values.password,
		callbackURL: `${appOrigin}${redirectTo}`,
	});
	if (error) {
		return failed(error);
	}
	return data?.token
		? { ok: true, next: redirectTo }
		: { ok: true, next: authPath("sign-in"), notice: "SIGN_UP_EMAIL" };
};

export const requestReset = async (
	client: AuthPageClient,
	email: string,
	appOrigin: string,
): Promise<FlowOutcome> => {
	const { error } = await client.requestPasswordReset({
		email: email.trim(),
		redirectTo: `${appOrigin}${authPath("reset-password")}`,
	});
	return error
		? failed(error)
		: { ok: true, next: authPath("sign-in"), notice: "FORGOT_PASSWORD_EMAIL" };
};

/** The reset link carries `?token=`; the server sends `?error=INVALID_TOKEN` (no token) for an expired link. */
export const resetTokenFrom = (search: string) => {
	const token = new URLSearchParams(search).get("token");
	return token && token !== "INVALID_TOKEN" ? token : null;
};

export const resetWithToken = async (
	client: AuthPageClient,
	newPassword: string,
	token: string,
): Promise<FlowOutcome> => {
	const { error } = await client.resetPassword({ newPassword, token });
	return error
		? failed(error)
		: { ok: true, next: authPath("sign-in"), notice: "RESET_PASSWORD_SUCCESS" };
};
