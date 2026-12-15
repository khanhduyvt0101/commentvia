import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { InstagramCommentEvent, KeywordRule } from "@commentvia/util";
import {
	findMatchingRule,
	getDefaultApiBaseUrl,
	getDefaultAppBaseUrl,
	getDefaultWebsiteBaseUrl,
	trimTrailingSlash,
} from "@commentvia/util";

export type MetaConfig = {
	appId: string;
	appSecret: string;
	graphApiVersion: string;
	verifyToken: string;
};

export const metaConnectionPermissions = [
	{
		name: "instagram_business_basic",
		reason:
			"Identify the connected Instagram professional account and show account connection status.",
		required: true,
	},
	{
		name: "instagram_business_manage_comments",
		reason:
			"Read and manage comments so keyword rules can detect eligible comments and leave the public reply.",
		required: true,
	},
	{
		name: "instagram_business_manage_messages",
		reason:
			"Send the requested private reply or DM link after a viewer comments the configured keyword.",
		required: true,
	},
] as const;

export const facebookLoginPermissions = [
	{
		name: "email",
		reason: "Let users sign in to CommentVia with a Facebook account email.",
		required: true,
	},
	{
		name: "public_profile",
		reason: "Let users sign in with their Facebook profile name and avatar.",
		required: true,
	},
] as const;

export const requiredMetaPermissions = metaConnectionPermissions;

export const getPublicOrigins = () => {
	const apiUrl = trimTrailingSlash(getDefaultApiBaseUrl());
	const appUrl = trimTrailingSlash(getDefaultAppBaseUrl());
	const websiteUrl = trimTrailingSlash(getDefaultWebsiteBaseUrl());

	return {
		apiUrl,
		appUrl,
		websiteUrl,
		dataDeletionUrl: `${websiteUrl}/en/data-deletion`,
		privacyUrl: `${websiteUrl}/en/privacy`,
		termsUrl: `${websiteUrl}/en/terms`,
	};
};

/**
 * The Instagram Login app (`META_APP_ID` / `META_APP_SECRET`) only. Facebook sign-in keeps its own
 * `FACEBOOK_CLIENT_*` keys (`src/auth.ts`); the two never fall back to each other (one Meta app cannot use both
 * Instagram Login and Facebook Login).
 */
export const getMetaConfig = (): MetaConfig => ({
	appId: process.env.META_APP_ID ?? "",
	appSecret: process.env.META_APP_SECRET ?? "",
	graphApiVersion: process.env.META_GRAPH_API_VERSION ?? "v24.0",
	verifyToken: process.env.META_WEBHOOK_VERIFY_TOKEN ?? "commentvia-local",
});

export const verifyWebhookChallenge = (
	requestUrl: URL,
	config = getMetaConfig(),
) => {
	const mode = requestUrl.searchParams.get("hub.mode");
	const token = requestUrl.searchParams.get("hub.verify_token");
	const challenge = requestUrl.searchParams.get("hub.challenge");

	if (mode === "subscribe" && token === config.verifyToken && challenge) {
		return new Response(challenge, { status: 200 });
	}

	return new Response("Webhook verification failed", { status: 403 });
};

const decodeBase64Url = (value: string) => {
	const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
	const padded = normalized.padEnd(
		normalized.length + ((4 - (normalized.length % 4)) % 4),
		"=",
	);

	return Buffer.from(padded, "base64");
};

type SignedPayload = { user_id?: unknown; algorithm?: unknown };

/** HMAC-SHA256 of the payload part with the app secret; the payload when the signature matches, else undefined. */
const verifySignedRequest = (
	signedRequest: string,
	appSecret: string,
): SignedPayload | undefined => {
	const [encodedSignature, encodedPayload, extra] = signedRequest.split(".");
	if (!(encodedSignature && encodedPayload) || extra !== undefined) {
		return undefined;
	}
	const signature = decodeBase64Url(encodedSignature);
	const expected = createHmac("sha256", appSecret)
		.update(encodedPayload)
		.digest();
	if (
		signature.length !== expected.length ||
		!timingSafeEqual(signature, expected)
	) {
		return undefined;
	}
	try {
		const payload = JSON.parse(
			decodeBase64Url(encodedPayload).toString("utf8"),
		) as unknown;
		return payload && typeof payload === "object"
			? (payload as SignedPayload)
			: {};
	} catch {
		return {};
	}
};

const readSignedRequestField = async (request: Request) => {
	const contentType = request.headers.get("Content-Type") ?? "";
	try {
		if (contentType.includes("application/json")) {
			const body = (await request.json()) as { signed_request?: unknown };
			return typeof body?.signed_request === "string"
				? body.signed_request
				: "";
		}
		if (
			contentType.includes("application/x-www-form-urlencoded") ||
			contentType.includes("multipart/form-data")
		) {
			const value = (await request.formData()).get("signed_request");
			return typeof value === "string" ? value : "";
		}
	} catch {
		return "";
	}
	return "";
};

/**
 * A Meta `signed_request` callback (data deletion, deauthorize): POST with `signed_request` (form or JSON), signed
 * with `META_APP_SECRET`. No secret = 503; not a POST, missing or malformed = 400; wrong signature = 403. Returns the
 * Meta user id it names (professional `user_id` or app-scoped id), or the error response.
 */
const readSignedRequest = async (
	request: Request,
): Promise<{ userId: string } | { error: Response }> => {
	const fail = (status: number, error: string) => ({
		error: Response.json({ error }, { status }),
	});
	const { appSecret } = getMetaConfig();
	if (!appSecret) return fail(503, "not_configured");
	if (request.method !== "POST") return fail(400, "signed_request_required");
	const signedRequest = await readSignedRequestField(request);
	if (!signedRequest.includes(".")) {
		return fail(400, "signed_request_required");
	}
	const payload = verifySignedRequest(signedRequest, appSecret);
	if (!payload) return fail(403, "invalid_signature");
	if (
		payload.algorithm !== undefined &&
		String(payload.algorithm).toUpperCase() !== "HMAC-SHA256"
	) {
		return fail(400, "unsupported_algorithm");
	}
	const userId =
		typeof payload.user_id === "string" || typeof payload.user_id === "number"
			? String(payload.user_id)
			: "";
	if (!userId) return fail(400, "user_id_required");
	return { userId };
};

/**
 * Meta's data deletion callback. A valid signed request deletes that Instagram user's connection data through
 * `deleteData` (`deleteInstagramData` in `connections.ts`; passed in to keep this module free of the database) and
 * answers Meta's `{ url, confirmation_code }` with a random, unguessable code. Errors: see `readSignedRequest`.
 */
export const handleMetaDataDeletion = async (
	request: Request,
	deleteData: (metaUserId: string) => Promise<unknown>,
): Promise<Response> => {
	const signed = await readSignedRequest(request);
	if ("error" in signed) return signed.error;
	await deleteData(signed.userId);
	const confirmationCode = `del_${randomBytes(16).toString("hex")}`;
	const { dataDeletionUrl } = getPublicOrigins();
	return Response.json({
		confirmation_code: confirmationCode,
		url: `${dataDeletionUrl}?code=${encodeURIComponent(confirmationCode)}`,
	});
};

/**
 * Meta's deauthorize callback (the person removed CommentVia from their Instagram apps): a valid signed request
 * marks that Instagram account disconnected and drops its token through `disconnect` (`deauthorizeInstagram` in
 * `connections.ts`). Errors: see `readSignedRequest`.
 */
export const handleMetaDeauthorize = async (
	request: Request,
	disconnect: (metaUserId: string) => Promise<unknown>,
): Promise<Response> => {
	const signed = await readSignedRequest(request);
	if ("error" in signed) return signed.error;
	await disconnect(signed.userId);
	return Response.json({ ok: true });
};

/**
 * Local demo only (`/webhooks/instagram/test`, off in production): reports which demo rule a comment matches.
 * Nothing is sent: real sends go through the worker with each user's own token (`src/graph-client.ts`).
 */
export const handleCommentAutomation = async (
	rules: KeywordRule[],
	event: InstagramCommentEvent,
) => {
	const match = findMatchingRule(rules, event);

	if (!match) {
		return {
			status: "skipped" as const,
			reason: "No enabled keyword rule matched this comment.",
		};
	}

	return {
		status: "skipped" as const,
		reason: "Demo only: nothing is sent.",
		ruleId: match.rule.id,
	};
};
