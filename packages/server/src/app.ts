/**
 * The API's request handler, moved verbatim out of `index.ts` so tests can call it without a listening server
 * (kit port). Routes, CORS and response shapes are unchanged; `/healthz` (kit health contract) is the only addition.
 */
import {
	getDefaultAppBaseUrl,
	getDefaultWebsiteBaseUrl,
	instagramCommentEventSchema,
	isLive,
	keywordRuleSchema,
} from "@commentvia/util";
import { RPCHandler } from "@orpc/server/fetch";
import { CORSPlugin } from "@orpc/server/plugins";
import { auth } from "./auth";
import {
	deauthorizeInstagram,
	deleteInstagramData,
	handleInstagramCallback,
} from "./connections";
import { healthzResponse } from "./healthz";
import { handleLinkTap } from "./links";
import {
	getPublicOrigins,
	handleCommentAutomation,
	handleMetaDataDeletion,
	handleMetaDeauthorize,
	requiredMetaPermissions,
	verifyWebhookChallenge,
} from "./meta";
import { handlePolarWebhook } from "./polar-webhook";
import { router } from "./router/index";
import { supportChat } from "./support-chat";
import { handleInstagramWebhook } from "./webhooks";

const demoRules = [
	keywordRuleSchema.parse({
		id: "rule_outfit",
		postUrl: "https://www.instagram.com/p/demo/",
		keyword: "outfit",
		dmLink: "https://shop.example.com/outfit",
		dmMessage:
			"Cam on ban nha. Link outfit minh gui day: https://shop.example.com/outfit",
		publicReply: "Minh vua gui link qua inbox nha.",
		enabled: true,
		createdAt: new Date().toISOString(),
	}),
];

const json = (payload: unknown, status = 200) =>
	new Response(JSON.stringify(payload, null, 2), {
		status,
		headers: { "Content-Type": "application/json" },
	});

const appOrigin = getDefaultAppBaseUrl();
const websiteOrigin = getDefaultWebsiteBaseUrl();
const allowedBrowserOrigins = new Set([appOrigin, websiteOrigin]);

const getCorsHeaders = (request: Request) => {
	const origin = request.headers.get("Origin");
	const requestHeaders =
		request.headers.get("Access-Control-Request-Headers") ??
		"content-type, authorization";

	if (!origin || !allowedBrowserOrigins.has(origin)) {
		return new Headers();
	}

	return new Headers({
		"Access-Control-Allow-Credentials": "true",
		"Access-Control-Allow-Headers": requestHeaders,
		"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
		"Access-Control-Allow-Origin": origin,
		Vary: "Origin",
	});
};

const withCors = (response: Response, request: Request) => {
	const headers = new Headers(response.headers);
	getCorsHeaders(request).forEach((value, key) => {
		headers.set(key, value);
	});

	return new Response(response.body, {
		headers,
		status: response.status,
		statusText: response.statusText,
	});
};

const isPublicRpcPath = (pathname: string) =>
	pathname.startsWith("/rpc/pricing/");

const rpcHandler = new RPCHandler(router, {
	plugins: [
		new CORSPlugin({
			allowHeaders: ["content-type", "authorization"],
			allowMethods: ["GET", "POST", "OPTIONS"],
			credentials: true,
			// The website may call only the public `pricing.*` procedures; everything else answers the app alone.
			origin: (origin, { request }) =>
				origin === websiteOrigin && isPublicRpcPath(request.url.pathname)
					? websiteOrigin
					: appOrigin,
		}),
	],
});

export async function handleRequest(request: Request): Promise<Response> {
	const url = new URL(request.url);

	// Support chat config (`/api/support/chat`): its own CORS for the commentvia.com hosts.
	const chat = await supportChat(request);
	if (chat) {
		return chat;
	}

	if (url.pathname.startsWith("/api/auth")) {
		if (request.method === "OPTIONS") {
			return new Response(null, {
				headers: getCorsHeaders(request),
				status: 204,
			});
		}

		return withCors(await auth.handler(request), request);
	}

	const { matched, response } = await rpcHandler.handle(request, {
		context: { headers: request.headers },
		prefix: "/rpc",
	});

	if (matched) {
		return response;
	}

	if (url.pathname === "/healthz") {
		return healthzResponse();
	}

	if (url.pathname === "/health") {
		return json({ ok: true, service: "commentvia-api" });
	}

	if (url.pathname === "/meta/requirements") {
		const origins = getPublicOrigins();

		return json({
			productionNeedsMetaReview: true,
			permissions: requiredMetaPermissions,
			accountType: "Instagram professional account (Business or Creator)",
			dataDeletionUrl: origins.dataDeletionUrl,
			oAuthCallbackUrl: `${origins.apiUrl}/meta/oauth/callback`,
		});
	}

	if (url.pathname === "/meta/oauth/callback") {
		return handleInstagramCallback(request);
	}

	if (url.pathname === "/meta/data-deletion") {
		return handleMetaDataDeletion(request, deleteInstagramData);
	}

	if (url.pathname === "/meta/deauthorize") {
		return handleMetaDeauthorize(request, deauthorizeInstagram);
	}

	if (url.pathname === "/webhooks/instagram" && request.method === "GET") {
		return verifyWebhookChallenge(url);
	}

	if (url.pathname === "/webhooks/instagram" && request.method === "POST") {
		return handleInstagramWebhook(request);
	}

	if (url.pathname === "/webhooks/polar" && request.method === "POST") {
		return handlePolarWebhook(request);
	}

	if (url.pathname.startsWith("/l/") && request.method === "GET") {
		return handleLinkTap(url.pathname.slice(3));
	}

	if (
		url.pathname === "/webhooks/instagram/test" &&
		request.method === "POST" &&
		!isLive
	) {
		// Local demo only: in production it would let anyone make the page send private replies.
		const event = instagramCommentEventSchema.safeParse(
			await request.json().catch(() => undefined),
		);
		if (!event.success) {
			return json({ error: "Invalid comment event" }, 400);
		}
		return json(await handleCommentAutomation(demoRules, event.data));
	}

	return json({ error: "Not found" }, 404);
}
