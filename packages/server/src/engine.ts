/**
 * The comment engine (design-spec §6.1-6.4): records every webhook comment once, matches the owner's live rules,
 * applies the Free cap (Viral Safety Net) and queues `send_jobs` for the worker (`src/worker.ts`). Inbox Assist taps
 * queue the link message. No Instagram call happens here, so the webhook answers fast.
 */
import { randomBytes } from "node:crypto";
import {
	capDecision,
	type Entitlements,
	type EntitlementInput,
	entitlementsFor,
	findMatchingRule,
	type KeywordRule,
	type MatchOptions,
} from "@commentvia/util";
import { and, count, eq, inArray, isNull, lt, min, or, sql } from "drizzle-orm";
import { db } from "./db/client";
import {
	igAccounts,
	keywordRules,
	replyEvents,
	type SelectIgAccount,
	type SelectKeywordRule,
	sendJobs,
	usageMonthly,
} from "./db/schema";
import { TAP_PREFIX } from "./messages";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const monthKey = (now: Date) => now.toISOString().slice(0, 7);
export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;
export const newLinkCode = () => randomBytes(8).toString("base64url");

/**
 * The seam T5 (billing) extends: what decides a user's plan. Until subscriptions exist every user is Free with the
 * reverse trial counted from their first Instagram connection.
 */
export const loadEntitlementInput = async (
	userId: string,
	now: Date,
): Promise<EntitlementInput> => {
	const [row] = await db
		.select({ first: min(igAccounts.connectedAt) })
		.from(igAccounts)
		.where(eq(igAccounts.userId, userId));
	return { plan: null, trialStartedAt: row?.first ?? null, now };
};

export const loadEntitlements = async (
	userId: string,
	now: Date,
): Promise<Entitlements> =>
	entitlementsFor(await loadEntitlementInput(userId, now));

/** DMs counted against the month: sent this month + private replies still waiting in the queue. */
export const monthUsage = async (igAccountId: string, now: Date) => {
	const [usage] = await db
		.select({ dmsSent: usageMonthly.dmsSent })
		.from(usageMonthly)
		.where(
			and(
				eq(usageMonthly.igAccountId, igAccountId),
				eq(usageMonthly.month, monthKey(now)),
			),
		);
	const [pending] = await db
		.select({ value: count() })
		.from(sendJobs)
		.where(
			and(
				eq(sendJobs.igAccountId, igAccountId),
				eq(sendJobs.kind, "private_reply"),
			),
		);
	const [forgiven] = await db
		.select({ first: min(usageMonthly.forgivenAt) })
		.from(usageMonthly)
		.where(eq(usageMonthly.igAccountId, igAccountId));
	return {
		used: (usage?.dmsSent ?? 0) + (pending?.value ?? 0),
		forgivenAt: forgiven?.first ?? null,
	};
};

/** Records the one forgiven overage month (first time only). */
const markForgiven = (tx: Tx, igAccountId: string, now: Date) =>
	tx
		.insert(usageMonthly)
		.values({ igAccountId, month: monthKey(now), dmsSent: 0, forgivenAt: now })
		.onConflictDoUpdate({
			target: [usageMonthly.igAccountId, usageMonthly.month],
			set: {
				forgivenAt: sql`coalesce(${usageMonthly.forgivenAt}, ${now.toISOString()}::timestamptz)`,
			},
		});

export const countSentDm = (
	tx: Tx | typeof db,
	igAccountId: string,
	now: Date,
) =>
	tx
		.insert(usageMonthly)
		.values({ igAccountId, month: monthKey(now), dmsSent: 1 })
		.onConflictDoUpdate({
			target: [usageMonthly.igAccountId, usageMonthly.month],
			set: { dmsSent: sql`${usageMonthly.dmsSent} + 1` },
		});

export type IncomingComment = {
	/** `entry[].id`: the professional account the comment is on. */
	igUserId: string;
	commentId: string;
	text: string;
	mediaId: string;
	fromId: string;
	fromUsername: string;
	createdAt: Date | null;
};

export type CommentOutcome =
	| { status: "ignored"; reason: "unknown_account" | "duplicate" }
	| {
			status: "queued" | "held" | "skipped" | "failed";
			reason?: string;
			eventId: string;
	  };

const ACTIVE_STATUSES = ["queued", "sent", "opened", "held"] as const;

const matchOptionsOf = (
	rule: SelectKeywordRule,
): Omit<MatchOptions, "keywords"> => {
	const raw = rule.matchOptions ?? {};
	return {
		...(typeof raw.ignoreAccents === "boolean"
			? { ignoreAccents: raw.ignoreAccents }
			: {}),
		...(typeof raw.allowTypos === "boolean"
			? { allowTypos: raw.allowTypos }
			: {}),
		...(typeof raw.locale === "string" ? { locale: raw.locale } : {}),
	};
};

const toMatchable = (rule: SelectKeywordRule) =>
	({
		id: rule.id,
		postUrl: rule.postUrl,
		keyword: rule.keyword,
		dmLink: rule.dmLink,
		dmMessage: rule.dmMessage,
		publicReply: rule.publicReply,
		enabled: true,
		createdAt: rule.createdAt.toISOString(),
		keywords: rule.keywords,
		matchOptions: matchOptionsOf(rule),
	}) as KeywordRule;

const matchRules = (rules: SelectKeywordRule[], comment: IncomingComment) => {
	const found = findMatchingRule(rules.map(toMatchable), {
		commentId: comment.commentId,
		mediaId: comment.mediaId,
		username: comment.fromUsername,
		text: comment.text,
		receivedAt: new Date().toISOString(),
	});
	const rule = found && rules.find((r) => r.id === found.rule.id);
	return found && rule ? { rule, kind: found.match.kind } : undefined;
};

const isLiveRule = (rule: SelectKeywordRule) =>
	rule.status === "active" && rule.enabled;

/**
 * Next-post rules: a live `next_post` rule without a media binds to the first media that gets a comment after it was
 * armed and that this account never had a comment on before (the webhook carries no media timestamp; documented in
 * docs/meta-behaviour.md). Pro (or trial) only. Returns the bound rule, if any.
 */
const bindNextPost = async (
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
	for (const rule of armed) {
		const armedAt = rule.armedAt ?? rule.createdAt;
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
		if (seenBefore) return [];
		const bound = await db
			.update(keywordRules)
			.set({ mediaId })
			.where(and(eq(keywordRules.id, rule.id), isNull(keywordRules.mediaId)))
			.returning();
		if (bound.length) return bound;
	}
	return [];
};

/** Records one webhook comment (once per comment id) and queues, holds or skips it. */
export const recordComment = async (
	comment: IncomingComment,
	now = new Date(),
): Promise<CommentOutcome> => {
	const [account] = await db
		.select()
		.from(igAccounts)
		.where(eq(igAccounts.igUserId, comment.igUserId));
	if (!account) return { status: "ignored", reason: "unknown_account" };
	const [existing] = await db
		.select({ id: replyEvents.id })
		.from(replyEvents)
		.where(eq(replyEvents.commentId, comment.commentId));
	if (existing) return { status: "ignored", reason: "duplicate" };

	const base = {
		id: newId("evt"),
		igAccountId: account.id,
		commentId: comment.commentId,
		mediaId: comment.mediaId,
		commenterId: comment.fromId,
		viewer: comment.fromUsername,
		comment: comment.text,
		reply: "",
		timeLabel: now.toISOString(),
		commentCreatedAt: comment.createdAt ?? now,
		receivedAt: now,
	};
	const insert = async (
		values: Partial<typeof replyEvents.$inferInsert>,
		after?: (tx: Tx) => Promise<unknown>,
	): Promise<CommentOutcome> =>
		db.transaction(async (tx) => {
			const [row] = await tx
				.insert(replyEvents)
				.values({ ...base, ...values })
				.onConflictDoNothing({ target: replyEvents.commentId })
				.returning({ id: replyEvents.id, status: replyEvents.status });
			if (!row) return { status: "ignored", reason: "duplicate" };
			await after?.(tx);
			return {
				status: row.status as "queued" | "held" | "skipped" | "failed",
				reason: values.reason ?? undefined,
				eventId: row.id,
			};
		});

	if (comment.fromId === account.igUserId) {
		return insert({ status: "skipped", reason: "own_comment" });
	}

	const entitlements = await loadEntitlements(account.userId, now);
	const ownRules = await db
		.select()
		.from(keywordRules)
		.where(
			and(
				eq(keywordRules.userId, account.userId),
				or(
					isNull(keywordRules.igAccountId),
					eq(keywordRules.igAccountId, account.id),
				),
			),
		)
		.orderBy(keywordRules.createdAt);
	const onMedia = [
		...ownRules.filter((rule) => rule.mediaId === comment.mediaId),
		...(await bindNextPost(account, ownRules, comment.mediaId, entitlements)),
	];
	const live = matchRules(onMedia.filter(isLiveRule), comment);
	if (!live) {
		const paused = matchRules(
			onMedia.filter((rule) => !isLiveRule(rule)),
			comment,
		);
		return paused
			? insert({
					status: "skipped",
					reason: "rule_paused",
					ruleId: paused.rule.id,
					matchKind: paused.kind,
				})
			: insert({ status: "skipped", reason: "no_match" });
	}
	const matched = { ruleId: live.rule.id, matchKind: live.kind };

	const [repeat] = await db
		.select({ id: replyEvents.id })
		.from(replyEvents)
		.where(
			and(
				eq(replyEvents.igAccountId, account.id),
				eq(replyEvents.ruleId, live.rule.id),
				eq(replyEvents.commenterId, comment.fromId),
				inArray(replyEvents.status, [...ACTIVE_STATUSES]),
			),
		)
		.limit(1);
	if (repeat) {
		return insert({
			...matched,
			status: "skipped",
			reason: "duplicate_commenter",
		});
	}
	if (account.status !== "connected") {
		return insert({
			...matched,
			status: "failed",
			reason: "connection_expired",
		});
	}

	const usage = await monthUsage(account.id, now);
	const decision = capDecision({
		tier: entitlements.tier,
		monthUsage: usage.used,
		forgivenAt: usage.forgivenAt,
		now,
		limit: entitlements.limits.dmsPerMonth,
	});
	if (decision === "hold") {
		return insert({ ...matched, status: "held" });
	}
	const eventId = base.id;
	return insert(
		{
			...matched,
			status: "queued",
			queuedAt: now,
			linkCode: newLinkCode(),
		},
		async (tx) => {
			if (decision === "send_forgiven" && !usage.forgivenAt) {
				await markForgiven(tx, account.id, now);
			}
			await tx.insert(sendJobs).values({
				id: newId("job"),
				igAccountId: account.id,
				replyEventId: eventId,
				kind: "private_reply",
				runAfter: now,
			});
		},
	);
};

export type IncomingTap = {
	igUserId: string;
	/** The IGSID of the person who tapped. */
	senderId: string;
	payload: string;
};

/**
 * Inbox Assist tap ("Send me the link" / "Tap again"): marks the event opened (once) and queues the link message.
 * Only for rules with Inbox Assist on an account whose plan includes it; repeated taps while a message is waiting
 * are ignored.
 */
export const recordTap = async (tap: IncomingTap, now = new Date()) => {
	if (!tap.payload.startsWith(TAP_PREFIX)) return "ignored" as const;
	const eventId = tap.payload.slice(TAP_PREFIX.length);
	const [row] = await db
		.select({ event: replyEvents, account: igAccounts, rule: keywordRules })
		.from(replyEvents)
		.innerJoin(igAccounts, eq(replyEvents.igAccountId, igAccounts.id))
		.innerJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
		.where(
			and(eq(replyEvents.id, eventId), eq(igAccounts.igUserId, tap.igUserId)),
		);
	if (!row?.rule.inboxAssist) return "ignored" as const;
	const entitlements = await loadEntitlements(row.account.userId, now);
	if (!entitlements.limits.inboxAssist) return "ignored" as const;
	const [pending] = await db
		.select({ id: sendJobs.id })
		.from(sendJobs)
		.where(
			and(
				eq(sendJobs.replyEventId, eventId),
				inArray(sendJobs.kind, ["link_message", "follow_prompt"]),
			),
		)
		.limit(1);
	if (pending) return "ignored" as const;
	await db.transaction(async (tx) => {
		await tx.insert(sendJobs).values({
			id: newId("job"),
			igAccountId: row.account.id,
			replyEventId: eventId,
			kind: "link_message",
			recipientId: tap.senderId,
			runAfter: now,
		});
		await markOpened(tx, eventId, now);
	});
	return "queued" as const;
};

/** First open of a reply event (link tap or Inbox Assist tap): opened_at, status `opened`, rule clicks + 1. */
export const markOpened = async (tx: Tx, eventId: string, now: Date) => {
	const [opened] = await tx
		.update(replyEvents)
		.set({ openedAt: now, status: "opened" })
		.where(and(eq(replyEvents.id, eventId), isNull(replyEvents.openedAt)))
		.returning({ ruleId: replyEvents.ruleId });
	if (opened?.ruleId) {
		await tx
			.update(keywordRules)
			.set({ clicks: sql`${keywordRules.clicks} + 1` })
			.where(eq(keywordRules.id, opened.ruleId));
	}
	return Boolean(opened);
};
