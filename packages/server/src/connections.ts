/**
 * Per-user Instagram connections: the OAuth `state` bound to the signed-in session, the `/meta/oauth/callback`
 * handler (code -> long-lived token -> /me -> webhook subscription -> encrypted upsert), the account list for the
 * app (never with tokens) and Meta data deletion. Redirects carry only `provider=meta` and an `error` code.
 */
import { createHash, randomBytes } from "node:crypto";
import { getDefaultAppBaseUrl, trimTrailingSlash } from "@commentvia/util";
import { eq, lt, or } from "drizzle-orm";
import { encryptToken } from "./crypto";
import { db } from "./db/client";
import {
	igAccounts,
	keywordRules,
	oauthStates,
	replyEvents,
} from "./db/schema";
import {
	buildAuthorizeUrl,
	exchangeCode,
	exchangeLongLived,
	getInstagramConfig,
	InstagramApiError,
	readProfile,
	subscribeWebhooks,
} from "./instagram";
import { getPublicOrigins, metaConnectionPermissions } from "./meta";
import { getSession } from "./session";
import { earliestConnection, markTrialStarted } from "./subscriptions";
import { captureHandled } from "./telemetry";

const STATE_TTL_MS = 10 * 60 * 1000;

const hashState = (state: string) =>
	createHash("sha256").update(state).digest("hex");

/** Payload of the `metaConnection` procedure for a signed-in user. */
export const createConnectPayload = async (session: {
	userId: string;
	sessionId: string;
}) => {
	const config = getInstagramConfig();
	const { apiUrl, dataDeletionUrl } = getPublicOrigins();
	const permissions = [...metaConnectionPermissions];
	const redirectUri =
		config?.redirectUri ??
		process.env.META_REDIRECT_URI ??
		`${apiUrl}/meta/oauth/callback`;

	if (!config) {
		return {
			configured: false,
			provider: "meta" as const,
			redirectUri,
			state: "",
			permissions,
			dataDeletionUrl,
		};
	}

	const state = randomBytes(32).toString("base64url");
	const now = new Date();
	await db.delete(oauthStates).where(lt(oauthStates.expiresAt, now));
	await db.insert(oauthStates).values({
		stateHash: hashState(state),
		userId: session.userId,
		sessionId: session.sessionId,
		expiresAt: new Date(now.getTime() + STATE_TTL_MS),
	});

	return {
		configured: true,
		provider: "meta" as const,
		authorizationUrl: buildAuthorizeUrl(config, state),
		redirectUri,
		state,
		permissions,
		dataDeletionUrl,
	};
};

const backToApp = (error?: string) => {
	const url = new URL(
		`${trimTrailingSlash(getDefaultAppBaseUrl())}/connections`,
	);
	url.searchParams.set("provider", "meta");
	if (error) {
		url.searchParams.set("error", error);
	}
	return Response.redirect(url.toString(), 302);
};

/** Consumes the state (single use) and checks it belongs to this session and has not expired. */
const consumeState = async (
	state: string,
	session: { userId: string; sessionId: string },
) => {
	const [row] = await db
		.delete(oauthStates)
		.where(eq(oauthStates.stateHash, hashState(state)))
		.returning();
	return Boolean(
		row &&
			row.userId === session.userId &&
			row.sessionId === session.sessionId &&
			row.expiresAt.getTime() > Date.now(),
	);
};

export const handleInstagramCallback = async (
	request: Request,
): Promise<Response> => {
	const url = new URL(request.url);
	const config = getInstagramConfig();
	if (!config) {
		return backToApp("not_configured");
	}
	if (url.searchParams.get("error")) {
		// The person declined on Instagram (error=access_denied); nothing to store.
		return backToApp("denied");
	}
	const code = url.searchParams.get("code");
	const state = url.searchParams.get("state");
	if (!(code && state)) {
		return backToApp("invalid_request");
	}

	const session = await getSession(request.headers);
	if (!session) {
		return backToApp("signed_out");
	}
	if (!(await consumeState(state, session))) {
		return backToApp("invalid_state");
	}

	try {
		const short = await exchangeCode(config, code);
		const long = await exchangeLongLived(config, short.accessToken);
		const profile = await readProfile(config, long.accessToken);

		const [existing] = await db
			.select({ userId: igAccounts.userId })
			.from(igAccounts)
			.where(eq(igAccounts.igUserId, profile.igUserId));
		if (existing && existing.userId !== session.userId) {
			// One Instagram account belongs to one CommentVia user; the other user must disconnect it first.
			return backToApp("account_in_use");
		}

		await subscribeWebhooks(config, long.accessToken);

		const now = new Date();
		// Read before the upsert: a reconnect rewrites `connected_at`, the reverse trial must not restart.
		const firstConnectedAt = await earliestConnection(session.userId);
		const values = {
			userId: session.userId,
			username: profile.username,
			appScopedId: profile.appScopedId,
			accessTokenEnc: encryptToken(long.accessToken, config.tokenKey),
			tokenExpiresAt: long.expiresAt,
			status: "connected" as const,
			connectedAt: now,
		};
		await db
			.insert(igAccounts)
			.values({
				id: `iga_${crypto.randomUUID()}`,
				igUserId: profile.igUserId,
				...values,
			})
			.onConflictDoUpdate({ target: igAccounts.igUserId, set: values });
		await markTrialStarted(session.userId, firstConnectedAt ?? now);
		return backToApp();
	} catch (error) {
		if (error instanceof InstagramApiError) {
			console.warn(`instagram connect: ${error.message}`);
			return backToApp(
				error.step === "subscribe" ? "subscribe_failed" : "exchange_failed",
			);
		}
		// Network or database failure: report only its kind (a fetch error can carry a URL with a token in it).
		const kind = error instanceof Error ? error.name : "unknown";
		captureHandled(new Error(`instagram connect failed: ${kind}`), {
			where: "instagram_connect",
		});
		return backToApp("exchange_failed");
	}
};

/** The signed-in user's connected accounts, without tokens. */
export const listConnections = async (userId: string) => {
	const rows = await db
		.select({
			id: igAccounts.id,
			igUserId: igAccounts.igUserId,
			username: igAccounts.username,
			status: igAccounts.status,
			tokenExpiresAt: igAccounts.tokenExpiresAt,
			lastWebhookAt: igAccounts.lastWebhookAt,
			connectedAt: igAccounts.connectedAt,
		})
		.from(igAccounts)
		.where(eq(igAccounts.userId, userId))
		.orderBy(igAccounts.connectedAt);
	return {
		configured: Boolean(getInstagramConfig()),
		accounts: rows.map((row) => ({
			...row,
			tokenExpiresAt: row.tokenExpiresAt?.toISOString() ?? null,
			lastWebhookAt: row.lastWebhookAt?.toISOString() ?? null,
			connectedAt: row.connectedAt.toISOString(),
		})),
	};
};

/**
 * Meta data deletion for one Instagram user id (professional or app-scoped): deletes the account (and its token),
 * its reply events, and unlinks the owner's rules from it. Returns the number of accounts deleted.
 */
export const deleteInstagramData = async (metaUserId: string) => {
	if (!metaUserId) {
		return 0;
	}
	return db.transaction(async (tx) => {
		const accounts = await tx
			.delete(igAccounts)
			.where(
				or(
					eq(igAccounts.igUserId, metaUserId),
					eq(igAccounts.appScopedId, metaUserId),
				),
			)
			.returning({ id: igAccounts.id });
		for (const account of accounts) {
			await tx
				.delete(replyEvents)
				.where(eq(replyEvents.igAccountId, account.id));
			await tx
				.update(keywordRules)
				.set({ igAccountId: null })
				.where(eq(keywordRules.igAccountId, account.id));
		}
		return accounts.length;
	});
};

/**
 * Meta deauthorize callback for one Instagram user id (professional or app-scoped): the account stays (rules and
 * Delivery Trail keep their history) but becomes `disconnected` with its token removed, so nothing is sent or read
 * for it until the owner reconnects (the OAuth callback writes a new token and `connected`). Returns the count.
 */
export const deauthorizeInstagram = async (metaUserId: string) => {
	if (!metaUserId) {
		return 0;
	}
	const accounts = await db
		.update(igAccounts)
		.set({ status: "disconnected", accessTokenEnc: "", tokenExpiresAt: null })
		.where(
			or(
				eq(igAccounts.igUserId, metaUserId),
				eq(igAccounts.appScopedId, metaUserId),
			),
		)
		.returning({ id: igAccounts.id });
	return accounts.length;
};
