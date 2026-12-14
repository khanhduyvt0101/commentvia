/**
 * Instagram Graph reads for the app (Instagram API with Instagram Login): the account's recent media and a media's
 * comments. Injectable: tests call `setGraphClient(fake)`; production uses `httpGraphClient` (global `fetch`).
 * Tokens only travel in the request query to graph.instagram.com; never log one or put it in an error.
 */
import { InstagramApiError } from "./instagram";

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

export interface GraphClient {
	/** The account's most recent media, newest first. */
	listMedia(token: string, limit: number): Promise<GraphMedia[]>;
	/** Comments on one media, stopping once a page holds only comments older than `since`. */
	listComments(
		token: string,
		mediaId: string,
		since: Date,
	): Promise<GraphComment[]>;
}

const MAX_COMMENT_PAGES = 6;

const version = () => process.env.META_GRAPH_API_VERSION ?? "v24.0";

const getJson = async (step: string, url: URL | string) => {
	const response = await fetch(url);
	const body = (await response.json().catch(() => ({}))) as {
		data?: unknown[];
		paging?: { next?: string };
		error?: { code?: number; type?: string };
	};
	if (!response.ok || body.error) {
		throw new InstagramApiError(
			step,
			response.status,
			response.status === 401 ||
				body.error?.code === 190 ||
				body.error?.type === "OAuthException",
		);
	}
	return body;
};

export const httpGraphClient: GraphClient = {
	async listMedia(token, limit) {
		const url = new URL(`https://graph.instagram.com/${version()}/me/media`);
		url.searchParams.set(
			"fields",
			"id,caption,media_type,media_url,thumbnail_url,permalink,timestamp",
		);
		url.searchParams.set("limit", String(limit));
		url.searchParams.set("access_token", token);
		const body = await getJson("media", url);
		return (body.data ?? []) as GraphMedia[];
	},
	async listComments(token, mediaId, since) {
		const url = new URL(
			`https://graph.instagram.com/${version()}/${encodeURIComponent(mediaId)}/comments`,
		);
		url.searchParams.set("fields", "id,text,username,timestamp,from");
		url.searchParams.set("limit", "50");
		url.searchParams.set("access_token", token);
		const comments: GraphComment[] = [];
		let next: string | undefined = url.toString();
		for (let page = 0; next && page < MAX_COMMENT_PAGES; page += 1) {
			const body = await getJson("comments", next);
			const data = (body.data ?? []) as GraphComment[];
			comments.push(...data);
			const anyRecent = data.some(
				(comment) => Date.parse(comment.timestamp ?? "") >= since.getTime(),
			);
			next = anyRecent ? body.paging?.next : undefined;
		}
		return comments;
	},
};

let current: GraphClient = httpGraphClient;

export const graphClient = () => current;

/** Tests: swap in a fake Instagram; call with no argument to restore the real one. */
export const setGraphClient = (client?: GraphClient) => {
	current = client ?? httpGraphClient;
};
