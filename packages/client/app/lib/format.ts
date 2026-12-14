/**
 * Pure display helpers for the Trail, the Tally and the Rules list (no React, no i18n instance): they return
 * translation keys and numbers, the components translate. Unit tests: `test/format.test.ts`.
 */
import { DEFAULT_PER_HOUR } from "@commentvia/util/pacing";

export type TrailStatus =
	| "queued"
	| "sent"
	| "opened"
	| "held"
	| "expired"
	| "skipped"
	| "failed"
	| "delivered"
	| "needs review";

export type StatusTone =
	| "ok"
	| "okStrong"
	| "held"
	| "queued"
	| "fail"
	| "muted";
export type StatusIcon =
	| "CircleCheck"
	| "MailOpen"
	| "Hourglass"
	| "Clock"
	| "CircleX"
	| "CircleSlash"
	| "TimerOff"
	| "CircleAlert";

export interface StatusMeta {
	/** Key under `statusLabel.*`. */
	labelKey: string;
	icon: StatusIcon;
	tone: StatusTone;
}

const STATUS_META: Record<TrailStatus, StatusMeta> = {
	queued: { labelKey: "statusLabel.queued", icon: "Clock", tone: "queued" },
	sent: { labelKey: "statusLabel.sent", icon: "CircleCheck", tone: "ok" },
	// Legacy rows from before the Trail: delivered = sent.
	delivered: { labelKey: "statusLabel.sent", icon: "CircleCheck", tone: "ok" },
	opened: {
		labelKey: "statusLabel.opened",
		icon: "MailOpen",
		tone: "okStrong",
	},
	held: { labelKey: "statusLabel.held", icon: "Hourglass", tone: "held" },
	expired: { labelKey: "statusLabel.expired", icon: "TimerOff", tone: "muted" },
	skipped: {
		labelKey: "statusLabel.skipped",
		icon: "CircleSlash",
		tone: "muted",
	},
	failed: { labelKey: "statusLabel.failed", icon: "CircleX", tone: "fail" },
	"needs review": {
		labelKey: "statusLabel.review",
		icon: "CircleAlert",
		tone: "held",
	},
};

/** Status -> label key, icon name and colour tone (status is always icon + label + colour, spec §2.1). */
export const statusMeta = (status: string): StatusMeta =>
	STATUS_META[status as TrailStatus] ?? {
		labelKey: "statusLabel.unknown",
		icon: "CircleAlert",
		tone: "muted",
	};

/** Reason codes the server writes (`reply_events.reason`), spec §5.3. Unknown codes fall back to a generic label. */
export const KNOWN_REASONS = [
	"already_replied",
	"own_comment",
	"duplicate_commenter",
	"rule_paused",
	"no_match",
	"connection_expired",
	"rate_limited_retrying",
	"instagram_error",
	"follow_check_unknown",
] as const;

export const reasonKey = (reason: string | null | undefined): string | null => {
	if (!reason) return null;
	return (KNOWN_REASONS as readonly string[]).includes(reason)
		? `reason.${reason}`
		: "reason.other";
};

/** Instagram allows a private reply within 7 days of the comment. */
export const REPLY_WINDOW_DAYS = 7;
const DAY_MS = 86_400_000;

/** Whole days left (rounded up, never below 0) before a held comment can no longer be answered. */
export const heldDaysLeft = (
	commentAt: string | Date,
	now: Date = new Date(),
): number => {
	const start = new Date(commentAt).getTime();
	const left = start + REPLY_WINDOW_DAYS * DAY_MS - now.getTime();
	return Math.max(0, Math.ceil(left / DAY_MS));
};

export type Eta =
	| { key: "eta.underMinute" }
	| { key: "eta.minutes"; count: number };

/**
 * ETA of the queued DM at `position` (1 = next to go) at the account's safe pace (`perHour`, default 600/h):
 * position * 3600 / perHour seconds. Under a minute is said as such; else whole minutes rounded up.
 */
export const queueEta = (position: number, perHour = DEFAULT_PER_HOUR): Eta => {
	const seconds = Math.max(1, position) * (3600 / perHour);
	if (seconds < 60) return { key: "eta.underMinute" };
	return { key: "eta.minutes", count: Math.ceil(seconds / 60) };
};

/**
 * Signed delta for display (`+12`, `−3` with a real minus sign, `0`), or null when the API sent no delta (the
 * previous period had no data: never invented).
 */
export const formatDelta = (
	delta: number | null | undefined,
	format: (value: number) => string = String,
): string | null => {
	if (delta === null || delta === undefined || Number.isNaN(delta)) return null;
	if (delta > 0) return `+${format(delta)}`;
	if (delta < 0) return `\u2212${format(-delta)}`;
	return format(0);
};

export type TallyRange = "today" | "7d" | "30d";

/** Days covered by a tally range. */
export const rangeDays = (range: TallyRange): number =>
	range === "today" ? 1 : range === "7d" ? 7 : 30;

/** The viewer's offset from UTC in minutes, as `tally.get` expects (`-getTimezoneOffset()`). */
export const utcOffsetMinutes = (date: Date = new Date()): number =>
	-date.getTimezoneOffset();

export interface TallyCountsLike {
	matched: number;
	sent: number;
	opened: number;
	queued: number;
	held: number;
	failed: number;
	expired: number;
	skipped: number;
}

export type SegmentKey =
	| "sent"
	| "opened"
	| "held"
	| "queued"
	| "failed"
	| "other";

export interface Segment {
	key: SegmentKey;
	value: number;
	/** Share of the bar in percent (0-100); the segments sum to 100 when anything was matched. */
	percent: number;
}

/**
 * The tally bar's segments in spec order (sent, opened, held, queued, failed) plus `other` (skipped + expired), so
 * the bar adds up to every matched comment. Zero segments are dropped.
 */
export const tallySegments = (counts: TallyCountsLike): Segment[] => {
	const values: [SegmentKey, number][] = [
		["sent", counts.sent],
		["opened", counts.opened],
		["held", counts.held],
		["queued", counts.queued],
		["failed", counts.failed],
		["other", counts.skipped + counts.expired],
	];
	const total = values.reduce((sum, [, value]) => sum + value, 0);
	if (total <= 0) return [];
	return values
		.filter(([, value]) => value > 0)
		.map(([key, value]) => ({ key, value, percent: (value / total) * 100 }));
};

/** Usage meter: share used (0-1, capped), and whether it crossed the 80% warning line. */
export const usageShare = (used: number, limit: number | null | undefined) => {
	if (!limit || limit <= 0) return null;
	const share = Math.min(1, Math.max(0, used / limit));
	return { share, warn: share >= 0.8 };
};

/** Splits `text` around [start, end) for a `<mark>`; null when the span is out of range. */
export const splitHighlight = (
	text: string,
	span: { start: number; end: number } | null | undefined,
): [string, string, string] | null => {
	if (
		!span ||
		span.start < 0 ||
		span.end > text.length ||
		span.start >= span.end
	)
		return null;
	return [
		text.slice(0, span.start),
		text.slice(span.start, span.end),
		text.slice(span.end),
	];
};

export type RelativeTime =
	| { key: "time.justNow" }
	| { key: "time.minutes" | "time.hours" | "time.days"; count: number };

/** Short relative time for Trail rows ("just now", "5 min", "3 h", "2 d"). */
export const relativeTime = (
	at: string | Date,
	now: Date = new Date(),
): RelativeTime => {
	const seconds = Math.max(0, (now.getTime() - new Date(at).getTime()) / 1000);
	if (seconds < 60) return { key: "time.justNow" };
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return { key: "time.minutes", count: minutes };
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return { key: "time.hours", count: hours };
	return { key: "time.days", count: Math.floor(hours / 24) };
};

/** Sparkline polyline points for `values` in a `width` x `height` box (flat line at the bottom for all-zero). */
export const sparklinePoints = (
	values: readonly number[],
	width: number,
	height: number,
	pad = 2,
): string => {
	if (values.length === 0) return "";
	const max = Math.max(...values, 0);
	const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
	return values
		.map((value, index) => {
			const x = pad + index * step;
			const y =
				max > 0
					? height - pad - (value / max) * (height - pad * 2)
					: height - pad;
			return `${x.toFixed(1)},${y.toFixed(1)}`;
		})
		.join(" ");
};
