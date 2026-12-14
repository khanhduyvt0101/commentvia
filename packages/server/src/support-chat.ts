/**
 * Support chat config route `GET /api/support/chat` (kit `@kit/support-chat`, desk https://support.khanhduy.com).
 * The website (anonymous) and the app (signed-in user) read it; the API never talks to the desk itself.
 * Env from `host/run-api.sh` (login Keychain): `LIBREDESK_URL`, `LIBREDESK_INBOX_ID`, `LIBREDESK_INBOX_SECRET`
 * (server-only). Outside `APP_ENV=production` or without URL/inbox the route answers `{ config: null }`.
 */
import { supportChatResponse } from "@kit/support-chat/server";
import { auth } from "./auth";
import { captureHandled } from "./telemetry";

/** The registrable domain whose hosts (www, app, api) share one chat (cookies on `.commentvia.com`). */
export const supportChatOwnDomain = "commentvia.com";

/**
 * The Cloudflare Tunnel reaches Bun over plain http, so `request.url` says `http:`. Rebuild it as https when the edge
 * says so, or the chat cookies would lose `Secure`.
 */
const asForwarded = (request: Request) => {
	const url = new URL(request.url);
	if (
		url.protocol === "http:" &&
		request.headers.get("x-forwarded-proto") === "https"
	) {
		url.protocol = "https:";
		return new Request(url, request);
	}
	return request;
};

export const supportChat = (
	request: Request,
	env: Record<string, string | undefined> = process.env,
) =>
	supportChatResponse(asForwarded(request), {
		url: env.LIBREDESK_URL,
		inboxId: env.LIBREDESK_INBOX_ID,
		secret: env.LIBREDESK_INBOX_SECRET,
		environment: env.APP_ENV,
		ownDomain: supportChatOwnDomain,
		user: async (r) => {
			const session = await auth.api.getSession({ headers: r.headers });
			const user = session?.user;
			return user ? { id: user.id, email: user.email, name: user.name } : null;
		},
		attributes: () => ({ release: env.APP_RELEASE }),
		onError: (error, { code }) =>
			captureHandled(error, { where: "support_chat", code }),
	});
