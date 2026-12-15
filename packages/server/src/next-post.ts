/**
 * Next-post binding for the comment engine (`src/engine.ts`): which armed `next_post` rule a newly commented media
 * gets. Reads the media publish time through the injectable Graph reader (`src/graph-client.ts`; tests swap a fake).
 */
import type { Entitlements } from "@commentvia/util";
import { and, eq, isNull, lt } from "drizzle-orm";
import { decryptToken, getTokenKey } from "./crypto";
import { db } from "./db/client";
import {
	keywordRules,
	replyEvents,
	type SelectIgAccount,
	type SelectKeywordRule,
} from "./db/schema";
import { graphReader } from "./graph-client";
import { InstagramApiError } from "./instagram";

const isLiveRule = (rule: SelectKeywordRule) =>
	rule.status === "active" && rule.enabled;

/** Media publish times never change: remembered per media id so a busy old post costs one Graph call. */
const mediaTimes = new Map<string, Date>();
const MEDIA_TIMES_MAX = 2000;
/** The webhook must answer fast: a slower Graph answer falls back to the heuristic. */
export const MEDIA_TIMESTAMP_TIMEOUT_MS = 3000;

type MediaTime = { at: Date } | { fallback: string };

/** When the media was published (Graph `GET /{media-id}?fields=timestamp`), or why it is unknown. */
const mediaPublishedAt = async (
	account: SelectIgAccount,
	mediaId: string,
): Promise<MediaTime> => {
	const cached = mediaTimes.get(mediaId);
	if (cached) return { at: cached };
	if (account.status !== "connected") return { fallback: "not_connected" };
	const key = getTokenKey();
	if (!key) return { fallback: "no_token_key" };
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		const token = decryptToken(account.accessTokenEnc, key);
		const at = await Promise.race([
			graphReader().mediaTimestamp({ token, mediaId }),
			new Promise<never>((_, reject) => {
				timer = setTimeout(
					() => reject(new Error("timeout")),
					MEDIA_TIMESTAMP_TIMEOUT_MS,
				);
			}),
		]);
		if (!at) return { fallback: "no_timestamp" };
		if (mediaTimes.size >= MEDIA_TIMES_MAX) mediaTimes.clear();
		mediaTimes.set(mediaId, at);
		return { at };
	} catch (error) {
		// Step + status only (InstagramApiError never carries the token or the body).
		return {
			fallback:
				error instanceof InstagramApiError
					? `graph_error:${error.step}:${error.status}`
					: error instanceof Error && error.message === "timeout"
						? "graph_timeout"
						: "graph_error",
		};
	} finally {
		clearTimeout(timer);
	}
};

/** No comment on this media was recorded before `armedAt` (the heuristic when the publish time is unknown). */
const unseenBefore = async (
	account: SelectIgAccount,
	mediaId: string,
	armedAt: Date,
) => {
	const [seenBefore] = await db
		.select({ id: replyEvents.id })
		.from(replyEvents)
		.where(
			and(
				eq(replyEvents.igAccountId, account.id),
				eq(replyEvents.mediaId, mediaId),
				lt(replyEvents.receivedAt, armedAt),
			),
		)
		.limit(1);
	return !seenBefore;
};

/**
 * Next-post rules: a live `next_post` rule without a media binds to the first media published at or after it was
 * armed (`armed_at`, else `created_at`), read from Graph `GET /{media-id}?fields=timestamp` through the injectable
 * reader. When the publish time is unknown (no token key, Graph error or timeout) it falls back to the first media
 * that gets a comment after arming and that this account never had a comment on before, and logs why
 * (docs/meta-behaviour.md). Pro (or trial) only. Returns the bound rule, if any.
 */
export const bindNextPost = async (
	account: SelectIgAccount,
	rules: SelectKeywordRule[],
	mediaId: string,
	entitlements: Entitlements,
) => {
	if (!(mediaId && entitlements.limits.nextPostRules)) return [];
	if (rules.some((rule) => rule.mediaId === mediaId)) return [];
	const armed = rules
		.filter((rule) => rule.nextPost && !rule.mediaId && isLiveRule(rule))
		.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
	if (armed.length === 0) return [];
	const published = await mediaPublishedAt(account, mediaId);
	if ("fallback" in published) {
		console.warn(
			JSON.stringify({
				event: "next_post_bind_fallback",
				igAccountId: account.id,
				mediaId,
				reason: published.fallback,
			}),
		);
	}
	for (const rule of armed) {
		const armedAt = rule.armedAt ?? rule.createdAt;
		const eligible =
			"at" in published
				? published.at.getTime() >= armedAt.getTime()
				: await unseenBefore(account, mediaId, armedAt);
		if (!eligible) continue;
		const bound = await db
			.update(keywordRules)
			.set({ mediaId })
			.where(and(eq(keywordRules.id, rule.id), isNull(keywordRules.mediaId)))
			.returning();
		if (bound.length) return bound;
	}
	return [];
};
