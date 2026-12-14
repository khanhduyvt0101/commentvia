import { expect, test } from "bun:test";
import { getDefaultApiBaseUrl, getDefaultAppBaseUrl } from "@commentvia/util";
import { verifyChatToken } from "@kit/support-chat/token";
import { handleRequest } from "../src/app";
import { supportChat } from "../src/support-chat";

// Essential flow: support chat identity. The app's signed-in user reaches the desk as themselves (signed token with
// their id), a visitor stays anonymous, only commentvia.com hosts get CORS, and nothing is on outside production.
const api = getDefaultApiBaseUrl();
const app = getDefaultAppBaseUrl();
const secret = "test-inbox-secret-0123456789abcdef";
const env = {
	APP_ENV: "production",
	APP_RELEASE: "test",
	LIBREDESK_URL: "https://desk.test",
	LIBREDESK_INBOX_ID: "inbox-1",
	LIBREDESK_INBOX_SECRET: secret,
};
const chatUrl = "https://api.commentvia.com/api/support/chat";

type Body = {
	config: {
		baseURL: string;
		inboxID: string;
		userJWT: string | null;
		cookieDomain?: string;
	} | null;
};

const read = async (response: Response | null) => {
	if (!response) throw new Error("the chat route did not answer");
	return (await response.json()) as Body;
};

test("outside production the route answers config null; other paths fall through", async () => {
	const off = await supportChat(new Request(chatUrl), {
		...env,
		APP_ENV: "development",
	});
	expect((await read(off)).config).toBeNull();
	expect(await supportChat(new Request(`${api}/health`), env)).toBeNull();
	// Wired into the handler: local runs answer null config instead of 404.
	const routed = await handleRequest(new Request(`${api}/api/support/chat`));
	expect(routed.status).toBe(200);
});

test("a visitor gets an anonymous config with own-domain CORS and cookie domain", async () => {
	const response = await supportChat(
		new Request(chatUrl, { headers: { origin: "https://commentvia.com" } }),
		env,
	);
	expect(response?.headers.get("access-control-allow-origin")).toBe(
		"https://commentvia.com",
	);
	const body = await read(response);
	expect(body.config).toMatchObject({
		baseURL: "https://desk.test",
		inboxID: "inbox-1",
		userJWT: null,
		cookieDomain: ".commentvia.com",
	});
	const other = await supportChat(
		new Request(chatUrl, { headers: { origin: "https://evil.example" } }),
		env,
	);
	expect(other?.headers.get("access-control-allow-origin")).toBeNull();
});

test("a signed-in user gets a token with their id, email and name", async () => {
	const email = `chat-${crypto.randomUUID()}@example.com`;
	const signUp = await handleRequest(
		new Request(`${api}/api/auth/sign-up/email`, {
			method: "POST",
			headers: { "content-type": "application/json", origin: app },
			body: JSON.stringify({
				email,
				password: "correct-horse-battery",
				name: "Chat User",
			}),
		}),
	);
	const user = ((await signUp.json()) as { user: { id: string } }).user;
	const cookie =
		signUp.headers
			.getSetCookie()
			.find((c) => c.startsWith("commentvia.session_token="))
			?.split(";")[0] ?? "";

	// Behind the tunnel the request arrives over http with x-forwarded-proto https: cookies stay Secure.
	const response = await supportChat(
		new Request(chatUrl.replace("https:", "http:"), {
			headers: { cookie, origin: app, "x-forwarded-proto": "https" },
		}),
		env,
	);
	const body = await read(response);
	const claims = await verifyChatToken(secret, String(body.config?.userJWT));
	expect(claims).toMatchObject({ external_user_id: user.id, email });
	expect(
		response?.headers
			.getSetCookie()
			.some(
				(c) => c.startsWith("kit-chat-identified-") && c.includes("Secure"),
			),
	).toBe(true);
});
