import type {
	DashboardPayload,
	DashboardRule,
	replyQueueItemSchema,
} from "@commentvia/contract";
import { and, desc, eq, gte } from "drizzle-orm";
import type { z } from "zod";
import { db } from "./client";
import { keywordRules, replyEvents } from "./schema";

type ReplyQueueItem = z.infer<typeof replyQueueItemSchema>;

const roundOneDecimal = (value: number) => Math.round(value * 10) / 10;

const toDashboardRule = (
	rule: typeof keywordRules.$inferSelect,
): DashboardRule => ({
	id: rule.id,
	name: rule.name,
	postUrl: rule.postUrl,
	keyword: rule.keyword,
	dmLink: rule.dmLink,
	publicReply: rule.publicReply,
	status: rule.status,
	sent: rule.sent,
	clicks: rule.clicks,
	conversionRate:
		rule.sent === 0 ? 0 : roundOneDecimal((rule.clicks / rule.sent) * 100),
});

const toReplyQueueItem = (
	event: typeof replyEvents.$inferSelect,
): ReplyQueueItem => ({
	id: event.id,
	viewer: event.viewer,
	comment: event.comment,
	reply: event.reply,
	status: event.status,
	time: event.timeLabel,
});

// Tenancy: every read is scoped to one better-auth user. Rows with user_id null (old demo seed) match nobody.
export async function listDashboardRules(userId: string) {
	const rows = await db
		.select()
		.from(keywordRules)
		.where(eq(keywordRules.userId, userId))
		.orderBy(desc(keywordRules.sent));

	return rows.map(toDashboardRule);
}

const DAY_MS = 24 * 60 * 60 * 1000;
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const dmStatuses = new Set(["delivered", "sent", "opened"]);

/** The last 7 days (UTC, oldest first) from the user's own reply events: real counts only, zeros when quiet. */
export const bucketActivity = (
	events: { receivedAt: Date; status: string }[],
	now: Date,
) => {
	const today = Date.UTC(
		now.getUTCFullYear(),
		now.getUTCMonth(),
		now.getUTCDate(),
	);
	const points = Array.from({ length: 7 }, (_, index) => {
		const start = today - (6 - index) * DAY_MS;
		return {
			start,
			day: weekdays[new Date(start).getUTCDay()] ?? "",
			comments: 0,
			dms: 0,
			clicks: 0,
		};
	});
	for (const event of events) {
		const time = event.receivedAt.getTime();
		const point = points.find(
			(candidate) => time >= candidate.start && time < candidate.start + DAY_MS,
		);
		if (!point) {
			continue;
		}
		point.comments += 1;
		if (dmStatuses.has(event.status)) {
			point.dms += 1;
		}
		if (event.status === "opened") {
			point.clicks += 1;
		}
	}
	return points.map(({ start: _start, ...point }) => point);
};

export async function getDashboardPayload(
	userId: string,
	range: DashboardPayload["range"] = "30d",
	now = new Date(),
): Promise<DashboardPayload> {
	// Events belong to a user through their rule.
	const ownEvents = eq(keywordRules.userId, userId);
	const [rules, recentEvents, queueRows] = await Promise.all([
		listDashboardRules(userId),
		db
			.select({
				receivedAt: replyEvents.receivedAt,
				status: replyEvents.status,
			})
			.from(replyEvents)
			.innerJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
			.where(
				and(
					ownEvents,
					gte(replyEvents.receivedAt, new Date(now.getTime() - 7 * DAY_MS)),
				),
			),
		db
			.select({ event: replyEvents })
			.from(replyEvents)
			.innerJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
			.where(ownEvents)
			.orderBy(desc(replyEvents.receivedAt))
			.limit(8),
	]);
	const activity = bucketActivity(recentEvents, now);

	const totalDms = rules.reduce((sum, rule) => sum + rule.sent, 0);
	const totalClicks = rules.reduce((sum, rule) => sum + rule.clicks, 0);
	const activeRules = rules.filter((rule) => rule.status === "active").length;

	// No period-over-period history is stored yet, so `change` stays empty (never an invented percentage).
	return {
		range,
		metrics: [
			{
				label: "DMs sent",
				value: totalDms,
				change: "",
				trend: "flat",
			},
			{
				label: "Link clicks",
				value: totalClicks,
				change: "",
				trend: "flat",
			},
			{
				label: "Active rules",
				value: activeRules,
				change: `${activeRules} live`,
				trend: "flat",
			},
			{
				label: "Avg click rate",
				value:
					totalDms === 0 ? 0 : roundOneDecimal((totalClicks / totalDms) * 100),
				change: "",
				trend: "flat",
			},
		],
		activity,
		rules,
		queue: queueRows.map((row) => toReplyQueueItem(row.event)),
	};
}
