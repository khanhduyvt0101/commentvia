/**
 * The ONE module the server talks to the Instagram Graph API through (sends: the worker; reads: the app's post picker
 * and missed-comment scan, `GraphReader`) (Instagram API with Instagram Login, graph.instagram.com).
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

export type GraphMedia = {
	id: string;
	caption?: string;
	media_type?: string;
	media_url?: string;
	thumbnail_url?: string;
	permalink?: string;
	timestamp?: string;
};

export type GraphComment = {
	id: string;
	text?: string;
	username?: string;
	timestamp?: string;
	from?: { id?: string; username?: string };
};

/** Reads for the app (`src/instagram-reads.ts`): never sends anything. */
export type GraphReader = {
	/** `GET /me/media`: the account's most recent media, newest first. */
	listMedia(input: { token: string; limit: number }): Promise<GraphMedia[]>;
	/** `GET /{media-id}/comments`, following pages until one holds only comments older than `since`. */
	listComments(input: {
		token: string;
		mediaId: string;
		since: Date;
	}): Promise<GraphComment[]>;
	/** `GET /{media-id}?fields=timestamp`: when the post/Reel was published, or null when Instagram does not say. */
	mediaTimestamp(input: {
		token: string;
		mediaId: string;
	}): Promise<Date | null>;
};

const MAX_COMMENT_PAGES = 6;

const getAuthed = async (step: string, url: URL | string, token: string) =>
	readJson(
		step,
		await fetch(url, { headers: { Authorization: `Bearer ${token}` } }),
	);

export const instagramGraphReader = (
	config: Pick<InstagramConfig, "graphApiVersion">,
): GraphReader => ({
	async listMedia({ token, limit }) {
		const url = graph(config, "/me/media");
		url.searchParams.set(
			"fields",
			"id,caption,media_type,media_url,thumbnail_url,permalink,timestamp",
		);
		url.searchParams.set("limit", String(limit));
		const body = await getAuthed("media", url, token);
		return (Array.isArray(body.data) ? body.data : []) as GraphMedia[];
	},
	async listComments({ token, mediaId, since }) {
		const url = graph(config, `/${encodeURIComponent(mediaId)}/comments`);
		url.searchParams.set("fields", "id,text,username,timestamp,from");
		url.searchParams.set("limit", "50");
		const comments: GraphComment[] = [];
		let next: string | undefined = url.toString();
		for (let page = 0; next && page < MAX_COMMENT_PAGES; page += 1) {
			const body = await getAuthed("comments", next, token);
			const data = (
				Array.isArray(body.data) ? body.data : []
			) as GraphComment[];
			comments.push(...data);
			const paging = body.paging as { next?: string } | undefined;
			const anyRecent = data.some(
				(comment) => Date.parse(comment.timestamp ?? "") >= since.getTime(),
			);
			next = anyRecent ? paging?.next : undefined;
		}
		return comments;
	},
	async mediaTimestamp({ token, mediaId }) {
		const url = graph(config, `/${encodeURIComponent(mediaId)}`);
		url.searchParams.set("fields", "timestamp");
		const body = await getAuthed("media_timestamp", url, token);
		const at =
			typeof body.timestamp === "string" ? Date.parse(body.timestamp) : NaN;
		return Number.isFinite(at) ? new Date(at) : null;
	},
});

const defaultReader = () =>
	instagramGraphReader({
		graphApiVersion: process.env.META_GRAPH_API_VERSION ?? "v24.0",
	});

let reader: GraphReader | undefined;

/** The reader the app procedures use (the real one unless a test swapped it). */
export const graphReader = () => {
	reader ??= defaultReader();
	return reader;
};

/** Tests: swap in a fake Instagram; call with no argument to restore the real reader. */
export const setGraphReader = (fake?: GraphReader) => {
	reader = fake;
};
