import { oc } from "@orpc/contract";
import { z } from "zod";
import { appErrors } from "./errors";
import { utcOffsetSchema } from "./rule";

/** `reply_events.status` (legacy `delivered` / `needs review` rows can still appear). */
export const trailStatusSchema = z.enum([
	"queued",
	"sent",
	"opened",
	"held",
	"expired",
	"skipped",
	"failed",
	"delivered",
	"needs review",
]);

/**
 * One Delivery Trail row (design-spec §5.3). Rows older than the plan's visible window (`trailDays`: Free 7, Pro 90)
 * come back `locked: true` with every content field null (the app shows them blurred with an upgrade hint).
 * `reason` is a code the app translates (`already_replied`, `own_comment`, `connection_expired`, ...).
 */
export const trailRowSchema = z.object({
	id: z.string(),
	locked: z.boolean(),
	status: trailStatusSchema,
	receivedAt: z.string(),
	ruleId: z.string().nullable(),
	ruleName: z.string().nullable(),
	mediaId: z.string().nullable(),
	/** Commenter handle without `@`. */
	handle: z.string().nullable(),
	comment: z.string().nullable(),
	reply: z.string().nullable(),
	reason: z.string().nullable(),
	matchKind: z.string().nullable(),
	sentAt: z.string().nullable(),
	openedAt: z.string().nullable(),
});

export const trailFilterSchema = z.object({
	status: z.array(trailStatusSchema).max(9).optional(),
	ruleId: z.string().min(1).optional(),
	mediaId: z.string().min(1).optional(),
	/** Commenter handle, part of it is enough (`@` optional). */
	handle: z.string().trim().max(60).optional(),
	/** Also show comments that matched no rule (`skipped: no_match`), hidden by default. */
	includeNoMatch: z.boolean().default(false),
});

export const trailListPayloadSchema = z.object({
	items: z.array(trailRowSchema),
	/** Pass back as `cursor` for the next page; null = no more rows. */
	nextCursor: z.string().nullable(),
	/** Visible history of the plan in days. */
	trailDays: z.number(),
});

export const trailDetailSchema = z.object({
	row: trailRowSchema,
	/** Mini timeline (null = step not reached, or the row is locked). */
	timeline: z.object({
		commentedAt: z.string().nullable(),
		receivedAt: z.string(),
		queuedAt: z.string().nullable(),
		sentAt: z.string().nullable(),
		openedAt: z.string().nullable(),
	}),
	/** The keyword span in `row.comment` (offsets into the original text), when it can be recomputed. */
	match: z
		.object({
			keyword: z.string(),
			kind: z.string(),
			start: z.number(),
			end: z.number(),
		})
		.nullable(),
});

export const trail = {
	list: oc
		.route({ method: "GET", path: "/trail/list", tags: ["Trail"] })
		.input(
			trailFilterSchema
				.extend({
					cursor: z.string().max(200).optional(),
					limit: z.number().int().min(1).max(100).default(30),
				})
				.optional(),
		)
		.output(trailListPayloadSchema),
	get: oc
		.route({ method: "GET", path: "/trail/get", tags: ["Trail"] })
		.input(z.object({ id: z.string().min(1) }))
		.output(trailDetailSchema),
	/** Pro: CSV of the visible Trail (same filters). Columns: received_at, handle, comment, rule, status, reason, sent_at, opened_at. */
	exportCsv: oc
		.route({ method: "POST", path: "/trail/export-csv", tags: ["Trail"] })
		.errors({ pro_required: appErrors.pro_required })
		.input(trailFilterSchema.optional())
		.output(
			z.object({ filename: z.string(), csv: z.string(), rows: z.number() }),
		),
};

export const tallyRangeSchema = z.enum(["today", "7d", "30d"]);

/** Counts by status for one period. `matched` = every comment that matched a rule (all statuses but `no_match`). */
export const tallyCountsSchema = z.object({
	matched: z.number(),
	sent: z.number(),
	opened: z.number(),
	queued: z.number(),
	held: z.number(),
	failed: z.number(),
	expired: z.number(),
	skipped: z.number(),
});

export const tallyPayloadSchema = z.object({
	range: tallyRangeSchema,
	from: z.string(),
	to: z.string(),
	counts: tallyCountsSchema,
	/** The previous period of equal length; null when it has no data. */
	previous: tallyCountsSchema.nullable(),
	/** counts - previous, per status; null when the previous period has no data (never invented). */
	delta: tallyCountsSchema.nullable(),
	/** Every rule with 7 daily `matched` points (oldest first, the last one is today). */
	rules: z.array(
		z.object({
			id: z.string(),
			name: z.string(),
			live: z.boolean(),
			sparkline: z.array(z.number()),
		}),
	),
});

export const tally = {
	get: oc
		.route({ method: "GET", path: "/tally", tags: ["Trail"] })
		.input(
			z.object({
				range: tallyRangeSchema.default("today"),
				/** The viewer's offset from UTC (`-new Date().getTimezoneOffset()`): where "today" starts. */
				utcOffsetMinutes: utcOffsetSchema.optional(),
			}),
		)
		.output(tallyPayloadSchema),
};

export type TrailRow = z.infer<typeof trailRowSchema>;
export type TrailListPayload = z.infer<typeof trailListPayloadSchema>;
export type TrailDetail = z.infer<typeof trailDetailSchema>;
export type TallyPayload = z.infer<typeof tallyPayloadSchema>;
export type TallyCounts = z.infer<typeof tallyCountsSchema>;
