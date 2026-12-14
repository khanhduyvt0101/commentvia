/**
 * Delivery Trail and Tally reads (design-spec §5.2, §5.3, §6.1) on `reply_events`. Scoped to the user's events
 * (`ownedEvent`); `skipped: no_match` rows are hidden unless asked for; rows older than the plan's `trailDays`
 * come back locked (no content); nothing older than 90 days is returned (purged by the nightly job).
 */
import type {
	TallyCounts,
	TallyPayload,
	TrailDetail,
	TrailRow,
	trailFilterSchema,
} from "@commentvia/contract";
import { matchComment } from "@commentvia/util";
import {
	and,
	count,
	desc,
	eq,
	gte,
	ilike,
	inArray,
	lt,
	type SQL,
	sql,
} from "drizzle-orm";
import type { z } from "zod";
import { notFound, proRequired } from "./app-errors";
import { db } from "./db/client";
import { ownedEvent } from "./db/owned";
import { keywordRules, replyEvents } from "./db/schema";
import { loadEntitlements } from "./engine";
import {
	DAY_MS,
	type TallyRange,
	startOfLocalDay,
	tallyPeriods,
} from "./periods";
import { ruleKeywords } from "./rule-store";

/** Rows are purged after this many days whatever the plan (design-spec §6.1). */
export const KEEP_DAYS = 90;
const EXPORT_MAX_ROWS = 10_000;

type TrailFilter = Partial<z.output<typeof trailFilterSchema>>;

const receivedMs = sql`date_trunc('milliseconds', ${replyEvents.receivedAt})`;
const notNoMatch = sql`not (${replyEvents.status} = 'skipped' and coalesce(${replyEvents.reason}, '') = 'no_match')`;

const iso = (value: Date | null) => value?.toISOString() ?? null;
const stripAt = (handle: string) => handle.replace(/^@+/, "");

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

// The cursor carries the millisecond-truncated time as Postgres formats it in UTC (ordering and the cursor compare the
// same truncated value, so rows with microsecond times are neither skipped nor repeated).
const encodeCursor = (at: string, id: string) =>
	Buffer.from(`${at}|${id}`).toString("base64url");

const decodeCursor = (cursor: string) => {
	const [at, ...rest] = Buffer.from(cursor, "base64url").toString().split("|");
	const id = rest.join("|");
	return at && /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(at) && id
		? { at, id }
		: undefined;
};

const rowSelect = {
	event: replyEvents,
	cursorAt: sql<string>`to_char(${receivedMs} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`,
	ruleName: keywordRules.name,
	ruleKeywords: keywordRules.keywords,
	ruleKeyword: keywordRules.keyword,
	ruleMatchOptions: keywordRules.matchOptions,
};

type JoinedRow = {
	event: typeof replyEvents.$inferSelect;
	ruleName: string | null;
};

const toTrailRow = (row: JoinedRow, visibleFrom: Date): TrailRow => {
	const { event } = row;
	const locked = event.receivedAt < visibleFrom;
	const base = {
		id: event.id,
		locked,
		status: event.status,
		receivedAt: event.receivedAt.toISOString(),
	};
	if (locked) {
		return {
			...base,
			ruleId: null,
			ruleName: null,
			mediaId: null,
			handle: null,
			comment: null,
			reply: null,
			reason: null,
			matchKind: null,
			sentAt: null,
			openedAt: null,
		};
	}
	return {
		...base,
		ruleId: event.ruleId,
		ruleName: row.ruleName,
		mediaId: event.mediaId,
		handle: stripAt(event.viewer),
		comment: event.comment,
		reply: event.reply,
		reason: event.reason,
		matchKind: event.matchKind,
		sentAt: iso(event.sentAt),
		openedAt: iso(event.openedAt),
	};
};

const windows = async (userId: string, now: Date) => {
	const entitlements = await loadEntitlements(userId, now);
	const trailDays = entitlements.limits.trailDays;
	return {
		entitlements,
		trailDays,
		visibleFrom: new Date(now.getTime() - trailDays * DAY_MS),
		keepFrom: new Date(now.getTime() - KEEP_DAYS * DAY_MS),
	};
};

const filterConditions = (
	userId: string,
	filter: TrailFilter,
	from: Date,
	visibleFrom: Date,
) => {
	const conditions: (SQL | undefined)[] = [
		ownedEvent(userId),
		gte(replyEvents.receivedAt, from),
	];
	if (!filter.includeNoMatch) conditions.push(notNoMatch);
	if (filter.status?.length) {
		conditions.push(inArray(replyEvents.status, filter.status));
	}
	if (filter.ruleId) conditions.push(eq(replyEvents.ruleId, filter.ruleId));
	if (filter.mediaId) conditions.push(eq(replyEvents.mediaId, filter.mediaId));
	const handle = filter.handle ? stripAt(filter.handle) : "";
	if (handle) {
		conditions.push(ilike(replyEvents.viewer, `%${escapeLike(handle)}%`));
		// A handle search never matches locked rows (their content is hidden).
		conditions.push(gte(replyEvents.receivedAt, visibleFrom));
	}
	return conditions;
};

export const listTrail = async (
	userId: string,
	input: TrailFilter & { cursor?: string; limit?: number } = {},
	now = new Date(),
) => {
	const { trailDays, visibleFrom, keepFrom } = await windows(userId, now);
	const limit = input.limit ?? 30;
	const conditions = filterConditions(userId, input, keepFrom, visibleFrom);
	const cursor = input.cursor ? decodeCursor(input.cursor) : undefined;
	if (cursor) {
		conditions.push(
			sql`(${receivedMs}, ${replyEvents.id}) < (${cursor.at}::timestamptz, ${cursor.id})`,
		);
	}
	const rows = await db
		.select(rowSelect)
		.from(replyEvents)
		.leftJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
		.where(and(...conditions))
		.orderBy(desc(receivedMs), desc(replyEvents.id))
		.limit(limit + 1);
	const page = rows.slice(0, limit);
	const last = page.at(-1);
	return {
		items: page.map((row) => toTrailRow(row, visibleFrom)),
		nextCursor:
			rows.length > limit && last
				? encodeCursor(last.cursorAt, last.event.id)
				: null,
		trailDays,
	};
};

export const getTrailRow = async (
	userId: string,
	id: string,
	now = new Date(),
): Promise<TrailDetail> => {
	const { visibleFrom, keepFrom } = await windows(userId, now);
	const [row] = await db
		.select(rowSelect)
		.from(replyEvents)
		.leftJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
		.where(
			and(
				eq(replyEvents.id, id),
				ownedEvent(userId),
				gte(replyEvents.receivedAt, keepFrom),
			),
		);
	if (!row) {
		throw notFound("Trail row");
	}
	const trailRow = toTrailRow(row, visibleFrom);
	const { event } = row;
	if (trailRow.locked) {
		return {
			row: trailRow,
			timeline: {
				commentedAt: null,
				receivedAt: trailRow.receivedAt,
				queuedAt: null,
				sentAt: null,
				openedAt: null,
			},
			match: null,
		};
	}
	const keywords = row.ruleKeyword
		? ruleKeywords({ keyword: row.ruleKeyword, keywords: row.ruleKeywords })
		: [];
	const options = row.ruleMatchOptions ?? {};
	const match = keywords.length
		? matchComment(event.comment, {
				keywords,
				ignoreAccents: options.ignoreAccents !== false,
				allowTypos: options.allowTypos !== false,
				locale: typeof options.locale === "string" ? options.locale : undefined,
			})
		: null;
	return {
		row: trailRow,
		timeline: {
			commentedAt: iso(event.commentCreatedAt),
			receivedAt: event.receivedAt.toISOString(),
			queuedAt: iso(event.queuedAt),
			sentAt: iso(event.sentAt),
			openedAt: iso(event.openedAt),
		},
		match,
	};
};

/** One CSV cell: quoted, and text that a spreadsheet would run as a formula is prefixed with `'`. */
const csvCell = (value: string | null) => {
	let text = value ?? "";
	if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
	return `"${text.replace(/"/g, '""')}"`;
};

const CSV_HEADER = [
	"received_at",
	"handle",
	"comment",
	"rule",
	"status",
	"reason",
	"sent_at",
	"opened_at",
];

export const exportTrailCsv = async (
	userId: string,
	filter: TrailFilter = {},
	now = new Date(),
) => {
	const { entitlements, visibleFrom } = await windows(userId, now);
	if (!entitlements.limits.funnelExport) {
		throw proRequired("export");
	}
	const rows = await db
		.select(rowSelect)
		.from(replyEvents)
		.leftJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
		.where(and(...filterConditions(userId, filter, visibleFrom, visibleFrom)))
		.orderBy(desc(receivedMs), desc(replyEvents.id))
		.limit(EXPORT_MAX_ROWS);
	const lines = [CSV_HEADER.join(",")];
	for (const { event, ruleName } of rows) {
		lines.push(
			[
				event.receivedAt.toISOString(),
				stripAt(event.viewer),
				event.comment,
				ruleName,
				event.status,
				event.reason,
				iso(event.sentAt),
				iso(event.openedAt),
			]
				.map(csvCell)
				.join(","),
		);
	}
	return {
		filename: `commentvia-trail-${now.toISOString().slice(0, 10)}.csv`,
		csv: `${lines.join("\r\n")}\r\n`,
		rows: rows.length,
	};
};

const emptyCounts = (): TallyCounts => ({
	matched: 0,
	sent: 0,
	opened: 0,
	queued: 0,
	held: 0,
	failed: 0,
	expired: 0,
	skipped: 0,
});

/** Disjoint segments: legacy `delivered` counts as sent; legacy `needs review` only in `matched`. */
const bucketOf: Record<string, keyof TallyCounts | undefined> = {
	sent: "sent",
	delivered: "sent",
	opened: "opened",
	queued: "queued",
	held: "held",
	failed: "failed",
	expired: "expired",
	skipped: "skipped",
};

const countPeriod = async (userId: string, from: Date, to: Date) => {
	const rows = await db
		.select({ status: replyEvents.status, n: count() })
		.from(replyEvents)
		.leftJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
		.where(
			and(
				ownedEvent(userId),
				notNoMatch,
				gte(replyEvents.receivedAt, from),
				lt(replyEvents.receivedAt, to),
			),
		)
		.groupBy(replyEvents.status);
	const counts = emptyCounts();
	for (const row of rows) {
		counts.matched += row.n;
		const bucket = bucketOf[row.status];
		if (bucket) counts[bucket] += row.n;
	}
	return counts;
};

export const getTally = async (
	userId: string,
	range: TallyRange,
	utcOffsetMinutes = 0,
	now = new Date(),
): Promise<TallyPayload> => {
	const { from, to, previousFrom, previousTo } = tallyPeriods(
		range,
		now,
		utcOffsetMinutes,
	);
	const sparkFrom = new Date(
		startOfLocalDay(now, utcOffsetMinutes).getTime() - 6 * DAY_MS,
	);
	const dayIndex = sql<number>`floor(extract(epoch from (${replyEvents.receivedAt} - ${sparkFrom.toISOString()}::timestamptz)) / 86400)::int`;
	const [counts, previous, rules, points] = await Promise.all([
		countPeriod(userId, from, to),
		countPeriod(userId, previousFrom, previousTo),
		db
			.select({
				id: keywordRules.id,
				name: keywordRules.name,
				enabled: keywordRules.enabled,
				status: keywordRules.status,
			})
			.from(keywordRules)
			.where(eq(keywordRules.userId, userId))
			.orderBy(keywordRules.createdAt),
		db
			.select({ ruleId: replyEvents.ruleId, day: dayIndex, n: count() })
			.from(replyEvents)
			.innerJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
			.where(
				and(
					eq(keywordRules.userId, userId),
					notNoMatch,
					gte(replyEvents.receivedAt, sparkFrom),
				),
			)
			.groupBy(sql`1`, sql`2`),
	]);
	const sparklines = new Map<string, number[]>();
	for (const point of points) {
		if (!point.ruleId) continue;
		const line = sparklines.get(point.ruleId) ?? Array(7).fill(0);
		if (point.day >= 0 && point.day < 7) line[point.day] += point.n;
		sparklines.set(point.ruleId, line);
	}
	const hasPrevious = previous.matched > 0;
	const delta = hasPrevious ? emptyCounts() : null;
	if (delta) {
		for (const key of Object.keys(delta) as (keyof TallyCounts)[]) {
			delta[key] = counts[key] - previous[key];
		}
	}
	return {
		range,
		from: from.toISOString(),
		to: to.toISOString(),
		counts,
		previous: hasPrevious ? previous : null,
		delta,
		rules: rules.map((rule) => ({
			id: rule.id,
			name: rule.name,
			live: rule.enabled && rule.status === "active",
			sparkline: sparklines.get(rule.id) ?? Array(7).fill(0),
		})),
	};
};
