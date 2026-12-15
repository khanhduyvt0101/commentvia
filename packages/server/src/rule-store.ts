/**
 * The app's rule editor on `keyword_rules` (columns from migration 0001; no new columns). Every read and write is
 * scoped to the signed-in user; another user's rule id answers NOT_FOUND. Plan checks (design-spec §5.4/5.5):
 * Pro-only fields are refused on Free with `pro_required`, turning a rule on past `limits.liveRules` is `rule_limit`.
 * The old columns (`keyword`, `public_reply`, `post_url`, `enabled`, `status`) stay filled so the old `rules` and
 * `dashboard` procedures and the webhook engine keep working.
 */
import type {
	Rule,
	RuleCreateData,
	RuleUpdateData,
} from "@commentvia/contract";
import type { Entitlements } from "@commentvia/util";
import { and, count, eq, gte, inArray, sql } from "drizzle-orm";
import { appError, notFound, proRequired } from "./app-errors";
import { db } from "./db/client";
import { pickAccount } from "./db/owned";
import { keywordRules, replyEvents, type SelectKeywordRule } from "./db/schema";
import { loadEntitlements } from "./engine";
import type { MessageLanguage } from "./message-texts";
import { startOfLocalDay } from "./periods";

/** `post_url` is NOT NULL and the old shape wants a URL: rules without a chosen post keep Instagram's home. */
const NO_POST_URL = "https://www.instagram.com/";

const isLive = (row: Pick<SelectKeywordRule, "enabled" | "status">) =>
	row.enabled && row.status === "active";

const toMatchOptions = (
	raw: Record<string, unknown>,
): Rule["matchOptions"] => ({
	ignoreAccents: raw.ignoreAccents !== false,
	allowTypos: raw.allowTypos !== false,
	...(typeof raw.locale === "string" ? { locale: raw.locale } : {}),
});

export const ruleKeywords = (
	row: Pick<SelectKeywordRule, "keyword" | "keywords">,
) => (row.keywords?.length ? row.keywords : [row.keyword]);

export const toRule = (
	row: SelectKeywordRule,
	today: Rule["today"] = { sent: 0, opened: 0 },
): Rule => ({
	id: row.id,
	name: row.name,
	igAccountId: row.igAccountId,
	mediaId: row.mediaId,
	postUrl: row.postUrl,
	nextPost: row.nextPost,
	keywords: ruleKeywords(row),
	matchOptions: toMatchOptions(row.matchOptions),
	dmMessage: row.dmMessage,
	dmLink: row.dmLink,
	replyVariants:
		row.replyVariants ?? (row.publicReply ? [row.publicReply] : []),
	inboxAssist: row.inboxAssist,
	followersOnly: row.followersOnly,
	namePost: row.namePost,
	live: isLive(row),
	status: row.status,
	sent: row.sent,
	clicks: row.clicks,
	today,
	createdAt: row.createdAt.toISOString(),
	updatedAt: row.updatedAt.toISOString(),
});

/** Today's sent (incl. opened) and opened DMs per rule. */
const todayCounts = async (ruleIds: string[], utcOffsetMinutes = 0) => {
	const counts = new Map<string, Rule["today"]>();
	if (ruleIds.length === 0) {
		return counts;
	}
	const rows = await db
		.select({
			ruleId: replyEvents.ruleId,
			status: replyEvents.status,
			n: count(),
		})
		.from(replyEvents)
		.where(
			and(
				inArray(replyEvents.ruleId, ruleIds),
				inArray(replyEvents.status, ["sent", "opened", "delivered"]),
				gte(
					replyEvents.receivedAt,
					startOfLocalDay(new Date(), utcOffsetMinutes),
				),
			),
		)
		.groupBy(replyEvents.ruleId, replyEvents.status);
	for (const row of rows) {
		if (!row.ruleId) continue;
		const entry = counts.get(row.ruleId) ?? { sent: 0, opened: 0 };
		entry.sent += row.n;
		if (row.status === "opened") {
			entry.opened += row.n;
		}
		counts.set(row.ruleId, entry);
	}
	return counts;
};

const ownRule = async (userId: string, id: string) => {
	const [row] = await db
		.select()
		.from(keywordRules)
		.where(and(eq(keywordRules.id, id), eq(keywordRules.userId, userId)));
	if (!row) {
		throw notFound("Rule");
	}
	return row;
};

const countLive = async (
	tx: Pick<typeof db, "select">,
	userId: string,
): Promise<number> => {
	const [row] = await tx
		.select({ n: count() })
		.from(keywordRules)
		.where(
			and(
				eq(keywordRules.userId, userId),
				eq(keywordRules.enabled, true),
				eq(keywordRules.status, "active"),
			),
		);
	return row?.n ?? 0;
};

/** Serializes live-limit checks of one user (two quick toggles cannot both pass). */
const lockUser = (tx: Pick<typeof db, "execute">, userId: string) =>
	tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`rules:${userId}`}))`);

const assertCanGoLive = async (
	tx: Pick<typeof db, "select" | "execute">,
	userId: string,
	entitlements: Entitlements,
) => {
	const limit = entitlements.limits.liveRules;
	if (limit === null) {
		return;
	}
	await lockUser(tx, userId);
	const live = await countLive(tx, userId);
	if (live >= limit) {
		throw appError("rule_limit", { limit, live });
	}
};

/** Pro-only values on a Free plan (only values that turn something ON are refused). */
const assertPlanAllows = (
	input: Partial<RuleCreateData>,
	entitlements: Entitlements,
) => {
	const { limits } = entitlements;
	if (input.nextPost && !limits.nextPostRules) {
		throw proRequired("next_post");
	}
	if (input.inboxAssist && !limits.inboxAssist) {
		throw proRequired("inbox_assist");
	}
	if (input.followersOnly && !limits.inboxAssist) {
		throw proRequired("followers_only");
	}
	if ((input.replyVariants?.length ?? 0) > limits.replyVariants) {
		throw proRequired("reply_variants", limits.replyVariants);
	}
};

/** Column values from editor fields (only the ones given). */
const columnsFrom = (input: Partial<RuleCreateData>) => {
	const set: Partial<typeof keywordRules.$inferInsert> = {};
	if (input.name !== undefined) set.name = input.name;
	if (input.keywords !== undefined) {
		set.keywords = input.keywords;
		set.keyword = input.keywords[0] ?? "";
	}
	if (input.matchOptions !== undefined) {
		set.matchOptions = { ...input.matchOptions };
	}
	if (input.dmMessage !== undefined) set.dmMessage = input.dmMessage;
	if (input.dmLink !== undefined) set.dmLink = input.dmLink;
	if (input.replyVariants !== undefined) {
		set.replyVariants = input.replyVariants;
		set.publicReply = input.replyVariants[0] ?? "";
	}
	if (input.postUrl !== undefined) set.postUrl = input.postUrl;
	if (input.inboxAssist !== undefined) set.inboxAssist = input.inboxAssist;
	if (input.followersOnly !== undefined)
		set.followersOnly = input.followersOnly;
	if (input.namePost !== undefined) set.namePost = input.namePost;
	if (input.mediaId !== undefined) {
		set.mediaId = input.mediaId;
		if (input.mediaId) set.nextPost = false;
	}
	if (input.nextPost !== undefined) {
		set.nextPost = input.nextPost;
		if (input.nextPost) set.mediaId = null;
	}
	return set;
};

export const listRules = async (userId: string, utcOffsetMinutes?: number) => {
	const [rows, entitlements] = await Promise.all([
		db
			.select()
			.from(keywordRules)
			.where(eq(keywordRules.userId, userId))
			.orderBy(keywordRules.createdAt),
		loadEntitlements(userId, new Date()),
	]);
	const today = await todayCounts(
		rows.map((row) => row.id),
		utcOffsetMinutes,
	);
	return {
		rules: rows.map((row) => toRule(row, today.get(row.id))),
		liveCount: rows.filter(isLive).length,
		liveLimit: entitlements.limits.liveRules,
	};
};

export const getRule = async (
	userId: string,
	id: string,
	utcOffsetMinutes?: number,
) => {
	const row = await ownRule(userId, id);
	const today = await todayCounts([row.id], utcOffsetMinutes);
	return toRule(row, today.get(row.id));
};

/** `dmLanguage` (the creator's app language for the fixed DM texts) rides in `match_options`: no new column. */
const withLanguage = (
	matchOptions: Record<string, unknown>,
	language: MessageLanguage | undefined,
) => (language ? { ...matchOptions, dmLanguage: language } : matchOptions);

export const createRule = async (
	userId: string,
	input: RuleCreateData,
	language?: MessageLanguage,
) => {
	const entitlements = await loadEntitlements(userId, new Date());
	assertPlanAllows(input, entitlements);
	const account = input.igAccountId
		? await pickAccount(userId, input.igAccountId)
		: await pickAccount(userId).catch(() => undefined);
	const live = input.live ?? true;
	const keywords = input.keywords;
	return db.transaction(async (tx) => {
		if (live) {
			await assertCanGoLive(tx, userId, entitlements);
		}
		const columns = columnsFrom(input);
		const [row] = await tx
			.insert(keywordRules)
			.values({
				id: `rule_${crypto.randomUUID()}`,
				userId,
				igAccountId: account?.id ?? null,
				name: input.name ?? keywords.join(", ").slice(0, 80),
				postUrl: NO_POST_URL,
				keyword: keywords[0] ?? "",
				dmMessage: input.dmMessage,
				dmLink: input.dmLink,
				publicReply: "",
				...columns,
				matchOptions: withLanguage(
					columns.matchOptions ?? { ignoreAccents: true, allowTypos: true },
					language,
				),
				enabled: live,
				status: live ? "active" : "paused",
			})
			.returning();
		if (!row) {
			throw new Error("rule insert returned nothing");
		}
		return toRule(row);
	});
};

export const updateRule = async (
	userId: string,
	input: RuleUpdateData,
	language?: MessageLanguage,
) => {
	const existing = await ownRule(userId, input.id);
	assertPlanAllows(input, await loadEntitlements(userId, new Date()));
	if (input.igAccountId !== undefined) {
		await pickAccount(userId, input.igAccountId);
	}
	const { id: _id, ...fields } = input;
	const set = columnsFrom(fields);
	if (input.igAccountId !== undefined) set.igAccountId = input.igAccountId;
	if (Object.keys(set).length === 0) {
		return getRule(userId, existing.id);
	}
	// A save keeps the saved language unless the request names one (new matchOptions replace the old object).
	const savedLanguage = existing.matchOptions?.dmLanguage;
	set.matchOptions = withLanguage(
		set.matchOptions ?? existing.matchOptions ?? {},
		language ??
			(typeof savedLanguage === "string"
				? (savedLanguage as MessageLanguage)
				: undefined),
	);
	const [row] = await db
		.update(keywordRules)
		.set(set)
		.where(
			and(eq(keywordRules.id, existing.id), eq(keywordRules.userId, userId)),
		)
		.returning();
	if (!row) {
		throw notFound("Rule");
	}
	return getRule(userId, row.id);
};

export const setRuleLive = async (
	userId: string,
	id: string,
	live: boolean,
) => {
	const existing = await ownRule(userId, id);
	if (isLive(existing) !== live) {
		const entitlements = live
			? await loadEntitlements(userId, new Date())
			: undefined;
		await db.transaction(async (tx) => {
			if (entitlements) {
				await assertCanGoLive(tx, userId, entitlements);
			}
			await tx
				.update(keywordRules)
				.set({ enabled: live, status: live ? "active" : "paused" })
				.where(and(eq(keywordRules.id, id), eq(keywordRules.userId, userId)));
		});
	}
	return getRule(userId, id);
};

/** Deletes the rule; its Delivery Trail rows go with it (foreign key cascade). */
export const deleteRule = async (userId: string, id: string) => {
	const deleted = await db
		.delete(keywordRules)
		.where(and(eq(keywordRules.id, id), eq(keywordRules.userId, userId)))
		.returning({ id: keywordRules.id });
	if (deleted.length === 0) {
		throw notFound("Rule");
	}
	return { ok: true as const };
};
