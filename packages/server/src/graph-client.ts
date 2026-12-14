/**
 * The ONE module the send worker talks to Instagram through (Instagram API with Instagram Login, graph.instagram.com).
 * Injectable: the worker takes a `GraphClient`, tests pass a fake (no live HTTP in tests). Every call sends the
 * account's token as a bearer header and throws `InstagramApiError` (step + status + flags only, never the token or
 * the message body) on failure.
 */
import { graph, type InstagramConfig, readJson } from "./instagram";

export type QuickReply = { title: string; payload: string };

export type OutgoingMessage = {
	text: string;
	/** Quick-reply buttons under the message (Inbox Assist "Send me the link", "Tap again"). */
	quickReplies?: QuickReply[];
};

export type GraphClient = {
	/** Private reply to a comment: `POST /{ig-user-id}/messages` with `recipient.comment_id`. */
	sendPrivateReply(input: {
		token: string;
		igUserId: string;
		commentId: string;
		message: OutgoingMessage;
	}): Promise<{ messageId: string | null }>;
	/** Message to a person who wrote to the account (24 h window): `recipient.id` = their IGSID. */
	sendMessage(input: {
		token: string;
		igUserId: string;
		recipientId: string;
		message: OutgoingMessage;
	}): Promise<{ messageId: string | null }>;
	/** Public reply under the comment: `POST /{comment-id}/replies`. */
	replyToComment(input: {
		token: string;
		commentId: string;
		text: string;
	}): Promise<{ id: string | null }>;
	/** `GET /{igsid}?fields=is_user_follow_business`: true/false, or null when Instagram does not say. */
	isFollower(input: { token: string; igsid: string }): Promise<boolean | null>;
};

const toMessage = (message: OutgoingMessage) => ({
	text: message.text,
	...(message.quickReplies?.length
		? {
				quick_replies: message.quickReplies.map((reply) => ({
					content_type: "text",
					title: reply.title,
					payload: reply.payload,
				})),
			}
		: {}),
});

const post = (url: URL, token: string, body: unknown) =>
	fetch(url, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify(body),
	});

const idOf = (body: Record<string, unknown>, key: string) =>
	body[key] ? String(body[key]) : null;

/** The real client (reads the global `fetch` at call time). */
export const instagramGraphClient = (
	config: Pick<InstagramConfig, "graphApiVersion">,
): GraphClient => ({
	async sendPrivateReply({ token, igUserId, commentId, message }) {
		const body = await readJson(
			"private_reply",
			await post(graph(config, `/${igUserId}/messages`), token, {
				recipient: { comment_id: commentId },
				message: toMessage(message),
			}),
		);
		return { messageId: idOf(body, "message_id") };
	},
	async sendMessage({ token, igUserId, recipientId, message }) {
		const body = await readJson(
			"send_message",
			await post(graph(config, `/${igUserId}/messages`), token, {
				recipient: { id: recipientId },
				message: toMessage(message),
			}),
		);
		return { messageId: idOf(body, "message_id") };
	},
	async replyToComment({ token, commentId, text }) {
		const body = await readJson(
			"public_reply",
			await post(graph(config, `/${commentId}/replies`), token, {
				message: text,
			}),
		);
		return { id: idOf(body, "id") };
	},
	async isFollower({ token, igsid }) {
		const url = graph(config, `/${igsid}`);
		url.searchParams.set("fields", "is_user_follow_business");
		const body = await readJson(
			"follow_check",
			await fetch(url, { headers: { Authorization: `Bearer ${token}` } }),
		);
		const value = body.is_user_follow_business;
		return typeof value === "boolean" ? value : null;
	},
});
