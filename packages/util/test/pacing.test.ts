import { expect, test } from "bun:test";
import {
	burstFor,
	consumeSend,
	etaFor,
	initialPacingState,
	nextSendAt,
	type PacingState,
} from "../lib/pacing.ts";

// Account safety: sending faster than the hourly budget risks an Instagram block.
const hour = 3_600_000;
const t0 = Date.UTC(2026, 11, 15);

/** Most sends inside any half-open window [t, t + 1 h). */
const maxInAnyHour = (sends: number[]) => {
	let max = 0;
	let left = 0;
	for (let right = 0; right < sends.length; right++) {
		while ((sends[right] as number) - (sends[left] as number) >= hour) left++;
		max = Math.max(max, right - left + 1);
	}
	return max;
};

const drain = (perHour: number, hours: number) => {
	let state: PacingState | null = null;
	let now = t0;
	const sends: number[] = [];
	while (now < t0 + hours * hour) {
		now = Math.max(now, nextSendAt(state, now, perHour).getTime());
		state = consumeSend(state, now, perHour);
		sends.push(now);
	}
	return sends;
};

test("a saturated queue never exceeds the per-hour budget in any rolling hour", () => {
	for (const perHour of [600, 120, 7]) {
		const max = maxInAnyHour(drain(perHour, 3));
		expect(max).toBeLessThanOrEqual(perHour);
		// ...and uses the budget (no needless slowness).
		expect(max).toBeGreaterThanOrEqual(perHour - 1);
	}
});

test("bursty arrivals stay under the budget too", () => {
	let state: PacingState | null = null;
	const sends: number[] = [];
	let clock = t0;
	for (let i = 0; i < 2000; i++) {
		clock += i % 50 === 0 ? 20 * 60_000 : 1000; // quiet gaps, then rushes
		const at = Math.max(clock, nextSendAt(state, clock).getTime());
		state = consumeSend(state, at);
		sends.push(at);
		clock = at;
	}
	expect(maxInAnyHour(sends)).toBeLessThanOrEqual(600);
});

test("the first sends go out at once, then one every hour / (perHour - burst)", () => {
	expect(burstFor(600)).toBe(6);
	let state = initialPacingState(t0);
	expect(nextSendAt(state, t0).getTime()).toBe(t0);
	for (let i = 0; i < 6; i++) state = consumeSend(state, t0);
	expect(nextSendAt(state, t0).getTime()).toBe(t0 + Math.ceil(hour / 594));
	expect(() => consumeSend(state, t0)).toThrow();
});

test("ETA for N queued", () => {
	const empty: PacingState = { tokens: 0, updatedAt: t0 };
	expect(etaFor(0, empty, t0).getTime()).toBe(t0);
	expect(etaFor(594, empty, t0).getTime()).toBe(t0 + hour);
	expect(etaFor(6, null, t0).getTime()).toBe(t0);
	expect(etaFor(600, null, t0).getTime()).toBe(t0 + hour);
	expect(etaFor(1200, null, t0).getTime()).toBe(
		t0 + Math.ceil((1194 / 594) * hour),
	);
	expect(etaFor(10, empty, new Date(t0), 60).getTime()).toBe(
		t0 + Math.ceil((10 / 59) * hour),
	);
});
