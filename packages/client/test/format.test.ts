import { describe, expect, test } from "bun:test";
import {
	formatDelta,
	heldDaysLeft,
	KNOWN_REASONS,
	queueEta,
	rangeDays,
	reasonKey,
	relativeTime,
	sparklinePoints,
	splitHighlight,
	statusMeta,
	tallySegments,
	usageShare,
	utcOffsetMinutes,
} from "../app/lib/format";
import en from "../app/locales/en/translation.json";

const lookup = (key: string): unknown =>
	key
		.split(".")
		.reduce<unknown>(
			(node, part) =>
				node && typeof node === "object"
					? (node as Record<string, unknown>)[part]
					: undefined,
			en,
		);

// Status is always icon + label + colour (spec §2.1); every status the API can send has a real, translated label.
describe("statusMeta", () => {
	test("maps every API status to an icon, a tone and an existing label", () => {
		const statuses = [
			"queued",
			"sent",
			"opened",
			"held",
			"expired",
			"skipped",
			"failed",
			"delivered",
			"needs review",
		];
		for (const status of statuses) {
			const meta = statusMeta(status);
			expect(typeof lookup(meta.labelKey)).toBe("string");
			expect(meta.icon.length).toBeGreaterThan(0);
		}
		expect(statusMeta("sent")).toEqual({
			labelKey: "statusLabel.sent",
			icon: "CircleCheck",
			tone: "ok",
		});
		expect(statusMeta("opened").icon).toBe("MailOpen");
		expect(statusMeta("held").tone).toBe("held");
		expect(statusMeta("failed")).toMatchObject({
			icon: "CircleX",
			tone: "fail",
		});
		expect(statusMeta("delivered").labelKey).toBe("statusLabel.sent");
	});

	test("unknown statuses get a generic label, never a crash", () => {
		expect(statusMeta("something_new")).toEqual({
			labelKey: "statusLabel.unknown",
			icon: "CircleAlert",
			tone: "muted",
		});
	});
});

describe("reasonKey", () => {
	test("every known reason has a translation; unknown codes fall back", () => {
		for (const reason of KNOWN_REASONS) {
			expect(typeof lookup(reasonKey(reason) as string)).toBe("string");
		}
		expect(reasonKey("brand_new_code")).toBe("reason.other");
		expect(reasonKey(null)).toBeNull();
		expect(reasonKey("")).toBeNull();
	});
});

describe("queueEta (600 DMs/hour)", () => {
	test("first places go in under a minute", () => {
		expect(queueEta(1)).toEqual({ key: "eta.underMinute" });
		expect(queueEta(9)).toEqual({ key: "eta.underMinute" });
	});
	test("later places round up to whole minutes", () => {
		expect(queueEta(10)).toEqual({ key: "eta.minutes", count: 1 });
		expect(queueEta(11)).toEqual({ key: "eta.minutes", count: 2 });
		expect(queueEta(600)).toEqual({ key: "eta.minutes", count: 60 });
		expect(queueEta(20, 300)).toEqual({ key: "eta.minutes", count: 4 });
	});
});

describe("heldDaysLeft", () => {
	const now = new Date("2026-12-15T12:00:00Z");
	test("counts whole days left in the 7-day reply window, rounded up", () => {
		expect(heldDaysLeft("2026-12-15T11:00:00Z", now)).toBe(7);
		expect(heldDaysLeft("2026-12-10T12:00:00Z", now)).toBe(2);
		expect(heldDaysLeft("2026-12-08T13:00:00Z", now)).toBe(1);
	});
	test("never goes below zero", () => {
		expect(heldDaysLeft("2026-12-01T00:00:00Z", now)).toBe(0);
	});
});

describe("formatDelta", () => {
	test("no delta from the API means nothing is shown (never invented)", () => {
		expect(formatDelta(null)).toBeNull();
		expect(formatDelta(undefined)).toBeNull();
	});
	test("signs with a real minus and uses the given number format", () => {
		expect(formatDelta(12)).toBe("+12");
		expect(formatDelta(-3)).toBe("\u22123");
		expect(formatDelta(0)).toBe("0");
		expect(
			formatDelta(1240, (value) => new Intl.NumberFormat("en").format(value)),
		).toBe("+1,240");
	});
});

describe("ranges", () => {
	test("range lengths and the UTC offset the API expects", () => {
		expect(rangeDays("today")).toBe(1);
		expect(rangeDays("7d")).toBe(7);
		expect(rangeDays("30d")).toBe(30);
		const date = new Date();
		expect(utcOffsetMinutes(date)).toBe(-date.getTimezoneOffset());
	});
});

describe("tallySegments", () => {
	const zero = {
		matched: 0,
		sent: 0,
		opened: 0,
		queued: 0,
		held: 0,
		failed: 0,
		expired: 0,
		skipped: 0,
	};
	test("empty tally has no segments (the card says so in words)", () => {
		expect(tallySegments(zero)).toEqual([]);
	});
	test("segments follow the spec order, drop zeros and add up to 100%", () => {
		const segments = tallySegments({
			...zero,
			matched: 40,
			sent: 20,
			opened: 10,
			held: 5,
			skipped: 3,
			expired: 2,
		});
		expect(segments.map((segment) => segment.key)).toEqual([
			"sent",
			"opened",
			"held",
			"other",
		]);
		expect(segments.find((segment) => segment.key === "other")?.value).toBe(5);
		const total = segments.reduce((sum, segment) => sum + segment.percent, 0);
		expect(Math.round(total)).toBe(100);
	});
});

describe("small helpers", () => {
	test("usageShare caps at 1 and warns from 80%", () => {
		expect(usageShare(640, 1000)).toEqual({ share: 0.64, warn: false });
		expect(usageShare(800, 1000)?.warn).toBe(true);
		expect(usageShare(1500, 1000)?.share).toBe(1);
		expect(usageShare(10, null)).toBeNull();
	});
	test("splitHighlight wraps a valid span only", () => {
		expect(splitHighlight("Link please", { start: 0, end: 4 })).toEqual([
			"",
			"Link",
			" please",
		]);
		expect(splitHighlight("abc", { start: 2, end: 9 })).toBeNull();
		expect(splitHighlight("abc", null)).toBeNull();
	});
	test("relativeTime buckets", () => {
		const now = new Date("2026-12-15T12:00:00Z");
		expect(relativeTime("2026-12-15T11:59:30Z", now)).toEqual({
			key: "time.justNow",
		});
		expect(relativeTime("2026-12-15T11:55:00Z", now)).toEqual({
			key: "time.minutes",
			count: 5,
		});
		expect(relativeTime("2026-12-15T09:00:00Z", now)).toEqual({
			key: "time.hours",
			count: 3,
		});
		expect(relativeTime("2026-12-13T11:00:00Z", now)).toEqual({
			key: "time.days",
			count: 2,
		});
	});
	test("sparkline: flat at the bottom when all zero, peak at the top otherwise", () => {
		expect(sparklinePoints([0, 0], 10, 10, 0)).toBe("0.0,10.0 10.0,10.0");
		expect(sparklinePoints([0, 4], 10, 10, 0)).toBe("0.0,10.0 10.0,0.0");
	});
});
