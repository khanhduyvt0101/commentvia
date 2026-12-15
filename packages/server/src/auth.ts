import { AsyncLocalStorage } from "node:async_hooks";
import { isLive } from "@commentvia/util";
import { APIError, type BetterAuthOptions, betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { pgPool } from "./db/client";
import { apiOrigin, appOrigin } from "./db/env";
import { facebookLoginPermissions } from "./meta";

const allowedProductionSignupEmails = new Set(["khanhduyvt0101@gmail.com"]);

const normalizeEmail = (email: string) => email.trim().toLocaleLowerCase();

// Set only by `createAccountOnHost` (the `create-owner` command run on the Mac mini), never by an HTTP request.
const hostBootstrap = new AsyncLocalStorage<true>();

/**
 * Production is invite-only. An invited email is not enough on its own: email sign-up does not prove the address
 * (no verification mail), so anyone could claim an invited address first and own that account. In production a new
 * account therefore needs an invited email that is either verified by the sign-in provider (Google) or created on
 * the host itself (`run-api.sh create-owner`).
 */
export const assertCanCreateAccount = (
	user: { email: string; emailVerified?: boolean | null },
	live = isLive,
	onHost = hostBootstrap.getStore() === true,
) => {
	if (!live) {
		return;
	}

	if (
		allowedProductionSignupEmails.has(normalizeEmail(user.email)) &&
		(user.emailVerified === true || onHost)
	) {
		return;
	}

	// `code` lets the app show this in the user's language (`authUi.INVITE_ONLY`); the message stays for other clients.
	throw new APIError("FORBIDDEN", {
		code: "INVITE_ONLY",
		message: "CommentVia is invite-only right now.",
	});
};

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
// Facebook sign-in has its own app keys: META_APP_ID/META_APP_SECRET now hold the Instagram Login app (src/instagram.ts).
const facebookClientId = process.env.FACEBOOK_CLIENT_ID;
const facebookClientSecret = process.env.FACEBOOK_CLIENT_SECRET;

const socialProviders = {
	...(googleClientId && googleClientSecret
		? {
				google: {
					accessType: "online",
					clientId: googleClientId,
					clientSecret: googleClientSecret,
					prompt: "select_account",
					scope: ["openid", "email", "profile"],
				},
			}
		: {}),
	...(facebookClientId && facebookClientSecret
		? {
				facebook: {
					clientId: facebookClientId,
					clientSecret: facebookClientSecret,
					fields: ["id", "name", "email", "picture"],
					scope: facebookLoginPermissions.map((permission) => permission.name),
				},
			}
		: {}),
} satisfies BetterAuthOptions["socialProviders"];

export const authOptions = {
	appName: "CommentVia",
	baseURL: apiOrigin,
	basePath: "/api/auth",
	database: pgPool,
	databaseHooks: {
		user: {
			create: {
				before: async (user) => {
					assertCanCreateAccount(user);
				},
			},
		},
	},
	emailAndPassword: {
		enabled: true,
		requireEmailVerification: false,
	},
	socialProviders,
	trustedOrigins: [appOrigin, apiOrigin],
	advanced: {
		cookiePrefix: "commentvia",
		useSecureCookies: process.env.NODE_ENV === "production",
	},
} satisfies BetterAuthOptions;

export const auth = betterAuth(authOptions);

/** Creates an email/password account from the host (not reachable over HTTP); the invite list still applies. */
export const createAccountOnHost = (body: {
	email: string;
	password: string;
	name: string;
}) => hostBootstrap.run(true, () => auth.api.signUpEmail({ body }));

export const runAuthMigrations = async () => {
	const migrations = await getMigrations(authOptions);
	if (
		migrations.toBeCreated.length === 0 &&
		migrations.toBeAdded.length === 0
	) {
		return;
	}

	await migrations.runMigrations();
};
