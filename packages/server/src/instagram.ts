/**
 * Instagram API with Instagram Login: the OAuth URLs and the few Graph calls the connection needs. Every call reads
 * the global `fetch` at call time so tests can swap in a fake Instagram (no live HTTP in tests). Tokens only travel
 * in request bodies/queries to Instagram; never put one in a log line, an error message or a redirect.
 */
import { getPublicOrigins, metaConnectionPermissions } from "./meta";
import { getTokenKey } from "./crypto";

export type InstagramConfig = {
	appId: string;
	appSecret: string;
	tokenKey: Buffer;
	graphApiVersion: string;
	redirectUri: string;
};

/**
 * Configured only with the Instagram app id/secret (`META_APP_ID`/`META_APP_SECRET`, from the Meta app's
 * "Instagram > API setup with Instagram login" page) AND a valid token key; otherwise the connection is off.
 */
export const getInstagramConfig = (): InstagramConfig | undefined => {
	const appId = process.env.META_APP_ID ?? "";
	const appSecret = process.env.META_APP_SECRET ?? "";
	const tokenKey = getTokenKey();
	if (!(appId && appSecret && tokenKey)) {
		return undefined;
	}
	return {
		appId,
		appSecret,
		tokenKey,
		graphApiVersion: process.env.META_GRAPH_API_VERSION ?? "v24.0",
		redirectUri:
			process.env.META_REDIRECT_URI ??
			`${getPublicOrigins().apiUrl}/meta/oauth/callback`,
	};
};

export const instagramScopes = metaConnectionPermissions.map(
	(permission) => permission.name,
);

export const buildAuthorizeUrl = (config: InstagramConfig, state: string) => {
	const url = new URL("https://www.instagram.com/oauth/authorize");
	url.searchParams.set("client_id", config.appId);
	url.searchParams.set("redirect_uri", config.redirectUri);
	url.searchParams.set("response_type", "code");
	url.searchParams.set("scope", instagramScopes.join(","));
	url.searchParams.set("state", state);
	return url.toString();
};

/**
 * A failed Instagram call. `authFailed` = the token is invalid/expired (Graph OAuthException 190 or HTTP 401);
 * `rateLimited` = HTTP 429 or a 4xx with Graph code 4/17/32/613 (back off and retry); `code` = Graph error code.
 */
export class InstagramApiError extends Error {
	constructor(
		readonly step: string,
		readonly status: number,
		readonly authFailed: boolean,
		readonly rateLimited = false,
		readonly code?: number,
	) {
		// Only the step and status: Graph error bodies can echo request data.
		super(`Instagram ${step} failed (${status})`);
	}
}

const RATE_LIMIT_CODES = new Set([4, 17, 32, 613]);

export const readJson = async (step: string, response: Response) => {
	const body = (await response.json().catch(() => ({}))) as Record<
		string,
		unknown
	> & { error?: { code?: number; type?: string } };
	if (!response.ok || body.error) {
		const code = body.error?.code;
		const rateLimited =
			response.status === 429 ||
			(response.status >= 400 &&
				response.status < 500 &&
				code !== undefined &&
				RATE_LIMIT_CODES.has(code));
		// Graph sends some throttles as OAuthException too (code 4/17/32/613): those are not auth failures.
		const authFailed =
			!rateLimited &&
			(response.status === 401 ||
				code === 190 ||
				body.error?.type === "OAuthException");
		throw new InstagramApiError(
			step,
			response.status,
			authFailed,
			rateLimited,
			code,
		);
	}
	return body;
};

export const graph = (
	config: Pick<InstagramConfig, "graphApiVersion">,
	path: string,
) => new URL(`https://graph.instagram.com/${config.graphApiVersion}${path}`);

/** code -> short-lived token (the response is either flat or wrapped in `data[0]`). */
export const exchangeCode = async (config: InstagramConfig, code: string) => {
	const body = await readJson(
		"code_exchange",
		await fetch("https://api.instagram.com/oauth/access_token", {
			method: "POST",
			body: new URLSearchParams({
				client_id: config.appId,
				client_secret: config.appSecret,
				grant_type: "authorization_code",
				redirect_uri: config.redirectUri,
				code,
			}),
		}),
	);
	const entry = (
		Array.isArray(body.data) ? (body.data[0] ?? {}) : body
	) as Record<string, unknown>;
	const accessToken = String(entry.access_token ?? "");
	if (!accessToken) {
		throw new InstagramApiError("code_exchange", 200, false);
	}
	return { accessToken };
};

type LongLivedToken = { accessToken: string; expiresAt: Date | null };

const toLongLived = (
	body: Record<string, unknown>,
	now: Date,
	step: string,
): LongLivedToken => {
	const accessToken = String(body.access_token ?? "");
	if (!accessToken) {
		throw new InstagramApiError(step, 200, false);
	}
	const seconds = Number(body.expires_in);
	return {
		accessToken,
		expiresAt: Number.isFinite(seconds)
			? new Date(now.getTime() + seconds * 1000)
			: null,
	};
};

/** short-lived -> long-lived (60 days). */
export const exchangeLongLived = async (
	config: InstagramConfig,
	shortToken: string,
	now = new Date(),
) => {
	const url = new URL("https://graph.instagram.com/access_token");
	url.searchParams.set("grant_type", "ig_exchange_token");
	url.searchParams.set("client_secret", config.appSecret);
	url.searchParams.set("access_token", shortToken);
	return toLongLived(
		await readJson("long_lived_exchange", await fetch(url)),
		now,
		"long_lived_exchange",
	);
};

/** Long-lived token -> a fresh long-lived token (only for tokens at least 24 h old and not expired). */
export const refreshLongLived = async (
	token: string,
	now = new Date(),
): Promise<LongLivedToken> => {
	const url = new URL("https://graph.instagram.com/refresh_access_token");
	url.searchParams.set("grant_type", "ig_refresh_token");
	url.searchParams.set("access_token", token);
	return toLongLived(
		await readJson("token_refresh", await fetch(url)),
		now,
		"token_refresh",
	);
};

/** `/me`: `user_id` = the professional account id webhooks use, `id` = the app-scoped id. */
export const readProfile = async (config: InstagramConfig, token: string) => {
	const url = graph(config, "/me");
	url.searchParams.set("fields", "user_id,username,id");
	url.searchParams.set("access_token", token);
	const body = await readJson("profile", await fetch(url));
	const igUserId = String(body.user_id ?? "");
	if (!igUserId) {
		throw new InstagramApiError("profile", 200, false);
	}
	return {
		igUserId,
		username: String(body.username ?? ""),
		appScopedId: body.id ? String(body.id) : null,
	};
};

/** Subscribe the account to this app's webhooks (comments + messages). */
export const subscribeWebhooks = async (
	config: InstagramConfig,
	token: string,
) => {
	const url = graph(config, "/me/subscribed_apps");
	url.searchParams.set("subscribed_fields", "comments,messages");
	url.searchParams.set("access_token", token);
	await readJson("subscribe", await fetch(url, { method: "POST" }));
};
