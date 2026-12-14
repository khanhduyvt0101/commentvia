/**
 * `media.recent` (post picker) and `scan.run` (missed-comment scan, dry run) on the user's connected account.
 * Instagram failures map to typed errors: a rejected token marks the account `needs_reconnect` and answers
 * `connection_expired`; anything else is `instagram_error`. Nothing here sends a message.
 */
import type { MediaItem, ScanPayload } from "@commentvia/contract";
import { matchComment } from "@commentvia/util";
import { and, eq, inArray } from "drizzle-orm";
import { appError } from "./app-errors";
import { decryptToken, getTokenKey } from "./crypto";
import { db } from "./db/client";
import { pickAccount } from "./db/owned";
import { igAccounts, replyEvents } from "./db/schema";
import {
	type GraphComment,
	type GraphMedia,
	graphReader,
} from "./graph-client";
import { InstagramApiError } from "./instagram";
import { DAY_MS } from "./periods";

const SCAN_DAYS = 7;
const SCAN_MEDIA = 10;
const ANSWERED = ["queued", "sent", "opened", "delivered"] as const;

type Account = Awaited<ReturnType<typeof pickAccount>>;

const accountToken = async (userId: string, igAccountId?: string) => {
	const account = await pickAccount(userId, igAccountId);
	const key = getTokenKey();
	if (!key) {
		// The Instagram connection is off on this server.
		throw appError("not_connected");
	}
	if (account.status !== "connected") {
		throw appError("connection_expired");
	}
	try {
		return { account, token: decryptToken(account.accessTokenEnc, key) };
	} catch {
		throw appError("connection_expired");
	}
};

/** Runs a Graph call and maps its failure to a typed error (never with the token or Graph's body). */
const graphCall = async <T>(account: Account, call: () => Promise<T>) => {
	try {
		return await call();
	} catch (error) {
		if (error instanceof InstagramApiError && error.authFailed) {
			await db
				.update(igAccounts)
				.set({ status: "needs_reconnect" })
				.where(eq(igAccounts.id, account.id));
			throw appError("connection_expired");
		}
		console.warn(
			`instagram read: ${error instanceof InstagramApiError ? error.message : error instanceof Error ? error.name : "unknown"}`,
		);
		throw appError("instagram_error");
	}
};

const toMediaItem = (media: GraphMedia): MediaItem => ({
	id: media.id,
	caption: Array.from(media.caption ?? "")
		.slice(0, 80)
		.join(""),
	mediaType: media.media_type ?? "",
	thumbnailUrl: media.thumbnail_url ?? media.media_url ?? null,
	mediaUrl: media.media_url ?? null,
	permalink: media.permalink ?? null,
	timestamp: media.timestamp ?? null,
});

export const recentMedia = async (
	userId: string,
	input: { igAccountId?: string; limit?: number } = {},
) => {
	const { account, token } = await accountToken(userId, input.igAccountId);
	const media = await graphCall(account, () =>
		graphReader().listMedia({ token, limit: input.limit ?? 24 }),
	);
	return {
		igAccountId: account.id,
		username: account.username,
		items: media.filter((item) => item.id).map(toMediaItem),
	};
};

type ScanInput = {
	keywords: string[];
	matchOptions?: {
		ignoreAccents?: boolean;
		allowTypos?: boolean;
		locale?: string;
	};
	igAccountId?: string;
	mediaIds?: string[];
};

const isOwnComment = (comment: GraphComment, account: Account) =>
	comment.from?.id === account.igUserId ||
	(comment.from?.username ?? comment.username) === account.username;

export const runScan = async (
	userId: string,
	input: ScanInput,
	now = new Date(),
): Promise<ScanPayload> => {
	const { account, token } = await accountToken(userId, input.igAccountId);
	const client = graphReader();
	const recent = await graphCall(account, () =>
		client.listMedia({ token, limit: 25 }),
	);
	const chosen = input.mediaIds?.length
		? recent.filter((media) => input.mediaIds?.includes(media.id))
		: recent.slice(0, SCAN_MEDIA);
	const since = new Date(now.getTime() - SCAN_DAYS * DAY_MS);
	const perMediaComments: { media: GraphMedia; comments: GraphComment[] }[] =
		[];
	for (const media of chosen) {
		const comments = await graphCall(account, () =>
			client.listComments({ token, mediaId: media.id, since }),
		);
		perMediaComments.push({
			media,
			comments: comments.filter((comment) => {
				const at = Date.parse(comment.timestamp ?? "");
				return (
					comment.id &&
					at >= since.getTime() &&
					at <= now.getTime() &&
					!isOwnComment(comment, account)
				);
			}),
		});
	}

	// Comments CommentVia already answered (or queued) are not "missed".
	const ids = perMediaComments.flatMap(({ comments }) =>
		comments.map((c) => c.id),
	);
	const answered = new Set<string>();
	for (let i = 0; i < ids.length; i += 500) {
		const rows = await db
			.select({ commentId: replyEvents.commentId })
			.from(replyEvents)
			.where(
				and(
					inArray(replyEvents.commentId, ids.slice(i, i + 500)),
					inArray(replyEvents.status, [...ANSWERED]),
				),
			);
		for (const row of rows) if (row.commentId) answered.add(row.commentId);
	}

	const options = {
		keywords: input.keywords,
		ignoreAccents: input.matchOptions?.ignoreAccents !== false,
		allowTypos: input.matchOptions?.allowTypos !== false,
		locale: input.matchOptions?.locale,
	};
	const perDay = Array<number>(SCAN_DAYS).fill(0);
	const people = new Set<string>();
	let scannedComments = 0;
	const perMedia = perMediaComments.map(({ media, comments }) => {
		let found = 0;
		let expiringToday = 0;
		for (const comment of comments) {
			scannedComments += 1;
			if (answered.has(comment.id)) continue;
			if (!matchComment(comment.text ?? "", options)) continue;
			const age = Date.parse(comment.timestamp ?? "") - since.getTime();
			found += 1;
			if (age < DAY_MS) expiringToday += 1;
			const day = Math.min(
				SCAN_DAYS - 1,
				Math.max(0, Math.floor(age / DAY_MS)),
			);
			perDay[day] = (perDay[day] ?? 0) + 1;
			people.add(
				comment.from?.id ??
					comment.from?.username ??
					comment.username ??
					comment.id,
			);
		}
		return { ...toMediaItem(media), found, expiringToday };
	});

	return {
		found: perMedia.reduce((sum, media) => sum + media.found, 0),
		expiringToday: perMedia.reduce(
			(sum, media) => sum + media.expiringToday,
			0,
		),
		people: people.size,
		perDay,
		perMedia,
		scannedMedia: chosen.length,
		scannedComments,
	};
};
