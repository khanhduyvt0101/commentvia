import { expect, test } from "bun:test";
import { planTokenRefresh } from "../src/token-refresh";

// Connections stay alive: long-lived tokens expiring within 10 days are refreshed daily; expired ones need a reconnect.
const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-15T00:00:00Z");
const account = (
	id: string,
	expiresInDays: number | null,
	extra: Partial<{ status: string; connectedDaysAgo: number }> = {},
) => ({
	id,
	status: extra.status ?? "connected",
	tokenExpiresAt:
		expiresInDays === null
			? null
			: new Date(now.getTime() + expiresInDays * DAY),
	connectedAt: new Date(now.getTime() - (extra.connectedDaysAgo ?? 30) * DAY),
});

test("refreshes connected tokens expiring in under 10 days, flags expired ones", () => {
	expect(
		planTokenRefresh(
			[
				account("soon", 3),
				account("edge", 9.9),
				account("fine", 10),
				account("later", 50),
				account("expired", -1),
				account("unknown", null),
				account("paused", 2, { status: "needs_reconnect" }),
				account("fresh", 2, { connectedDaysAgo: 0.5 }),
			],
			now,
		),
	).toEqual({ refresh: ["soon", "edge"], expired: ["expired"] });
});
