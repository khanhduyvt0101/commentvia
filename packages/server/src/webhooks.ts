/**
 * Instagram webhooks (`POST /webhooks/instagram`): the `X-Hub-Signature-256` HMAC of the RAW body with the app
 * secret is checked (timing-safe) before anything is parsed. No secret configured = 503 (feature off: unsigned
 * events are never processed). Comments are recorded and queued by `src/engine.ts`; Inbox Assist taps (quick reply
 * or postback payloads) queue the link message. The work is quick DB writes only, so Meta gets its 200 fast; a
 * failure answers 500 so Meta redelivers (comments are recorded once by comment id).
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./db/client";
import { igAccounts } from "./db/schema";
import { recordComment, recordTap } from "./engine";
import { captureHandled, track } from "./telemetry";

const text = (body: string, status: number) =>
	new Response(body, { status, headers: { "Content-Type": "text/plain" } });

export const signPayload = (raw: Uint8Array | string, secret: string) =>
	`sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`;

/** Timing-safe check of `sha256=<hex>` against the raw body. */
export const validSignature = (
	raw: Uint8Array,
	header: string,
	secret: string,
) => {
	const expected = Buffer.from(signPayload(raw, secret));
	const given = Buffer.from(header.trim());
	return given.length === expected.length && timingSafeEqual(given, expected);
};

type CommentChange = {
	field?: string;
	value?: {
		id?: string;
		text?: string;
		from?: { id?: string; username?: string };
		media?: { id?: string };
	};
};

type Messaging = {
	sender?: { id?: string };
	message?: { is_echo?: boolean; quick_reply?: { payload?: string } };
	postback?: { payload?: string };
};

type WebhookBody = {
	object?: string;
	entry?: {
		id?: string;
		time?: number;
		changes?: CommentChange[];
		messaging?: Messaging[];
	}[];
};

/** `entry.time` is epoch seconds (milliseconds in some payloads). */
const entryTime = (time: number | undefined) => {
	if (typeof time !== "number" || !Number.isFinite(time) || time <= 0) {
		return null;
	}
	return new Date(time > 1e12 ? time : time * 1000);
};

export const handleInstagramWebhook = async (
	request: Request,
	now = new Date(),
): Promise<Response> => {
	const secret = process.env.META_APP_SECRET ?? "";
	if (!secret) {
		return text("Instagram webhooks are not configured", 503);
	}
	const raw = new Uint8Array(await request.arrayBuffer());
	const header = request.headers.get("x-hub-signature-256");
	if (!header) {
		track("webhook_rejected", {
			provider: "instagram",
			reason: "bad_signature",
			is_internal: false,
		});
		return text("Missing signature", 401);
	}
	if (!validSignature(raw, header, secret)) {
		track("webhook_rejected", {
			provider: "instagram",
			reason: "bad_signature",
			is_internal: false,
		});
		return text("Invalid signature", 403);
	}
	let body: WebhookBody;
	try {
		body = JSON.parse(new TextDecoder().decode(raw)) as WebhookBody;
	} catch {
		track("webhook_rejected", {
			provider: "instagram",
			reason: "invalid_payload",
			is_internal: false,
		});
		return text("Invalid payload", 400);
	}
	if (body.object !== "instagram" || !Array.isArray(body.entry)) {
		return text("EVENT_RECEIVED", 200);
	}

	try {
		for (const entry of body.entry) {
			const igUserId = String(entry.id ?? "");
			if (!igUserId) continue;
			const touched = await db
				.update(igAccounts)
				.set({ lastWebhookAt: now })
				.where(eq(igAccounts.igUserId, igUserId))
				.returning({ id: igAccounts.id });
			if (touched.length === 0) continue; // Unknown account: ignore its events.

			for (const change of entry.changes ?? []) {
				const value = change.value;
				if (change.field !== "comments" || !value?.id) continue;
				track("webhook_received", {
					provider: "instagram",
					event_type: "comments",
					is_internal: false,
				});
				await recordComment(
					{
						igUserId,
						commentId: String(value.id),
						text: String(value.text ?? ""),
						mediaId: String(value.media?.id ?? ""),
						fromId: String(value.from?.id ?? ""),
						fromUsername: String(value.from?.username ?? ""),
						createdAt: entryTime(entry.time),
					},
					now,
				);
			}
			for (const item of entry.messaging ?? []) {
				if (item.message?.is_echo) continue;
				const payload =
					item.message?.quick_reply?.payload ?? item.postback?.payload;
				const senderId = item.sender?.id;
				if (!(payload && senderId)) continue;
				track("webhook_received", {
					provider: "instagram",
					event_type: "messaging",
					is_internal: false,
				});
				await recordTap({ igUserId, senderId, payload }, now);
			}
		}
	} catch (error) {
		captureHandled(error, { where: "instagram_webhook" });
		return text("Retry later", 500);
	}
	return text("EVENT_RECEIVED", 200);
};
