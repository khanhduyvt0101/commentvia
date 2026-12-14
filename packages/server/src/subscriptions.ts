/**
 * Billing state reads and the small writes outside the webhook (migration 0003 `subscriptions`): what
 * `loadEntitlementInput` reads, the reverse-trial start (set once at the first Instagram connection), founding seats.
 */
import { type EntitlementInput, entitlementsFor } from "@commentvia/util";
import { and, eq, gt, inArray, min, or, sql } from "drizzle-orm";
import { db } from "./db/client";
import { igAccounts, subscriptions } from "./db/schema";

export type SubscriptionRow = typeof subscriptions.$inferSelect;

/** Polar statuses that keep a paid plan working (the same set `entitlementsFor` uses). */
export const LIVE_STATUSES = ["active", "trialing", "past_due"] as const;

export const getSubscription = async (userId: string) => {
	const [row] = await db
		.select()
		.from(subscriptions)
		.where(eq(subscriptions.userId, userId));
	return row ?? null;
};

/** Pro because of a paid subscription right now (live, or cancelled with time left in the paid period). */
export const isPaidPro = (
	row: Pick<SubscriptionRow, "plan" | "status" | "currentPeriodEnd"> | null,
	now: Date,
) =>
	row !== null &&
	entitlementsFor({
		plan: row.plan === "owner" ? null : row.plan,
		subscriptionStatus: row.status,
		currentPeriodEnd: row.currentPeriodEnd,
		now,
	}).reason === "subscription";

/** Owner by env `OWNER_EMAIL` (optional; the `comp-invited --owner` flag stores plan `owner` instead). */
const isOwnerByEmail = async (userId: string) => {
	const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
	if (!ownerEmail) return false;
	const result = await db.execute<{ email: string }>(
		sql`select email from "user" where id = ${userId}`,
	);
	return result.rows[0]?.email.trim().toLowerCase() === ownerEmail;
};

/** Earliest `connected_at` of the user's accounts (users connected before 0003 without a frozen trial start). */
export const earliestConnection = async (userId: string) => {
	const [row] = await db
		.select({ first: min(igAccounts.connectedAt) })
		.from(igAccounts)
		.where(eq(igAccounts.userId, userId));
	return row?.first ?? null;
};

/** Everything but `now` of the user's `EntitlementInput` (precedence itself: `entitlementsFor` in util). */
export const loadBillingInput = async (
	userId: string,
): Promise<Omit<EntitlementInput, "now">> => {
	const [row, owner] = await Promise.all([
		getSubscription(userId),
		isOwnerByEmail(userId),
	]);
	const trialStartedAt =
		row?.trialStartedAt ?? (await earliestConnection(userId));
	return {
		plan: owner ? "owner" : (row?.plan ?? null),
		subscriptionStatus: row?.status ?? null,
		currentPeriodEnd: row?.currentPeriodEnd ?? null,
		compUntil: row?.compUntil ?? null,
		trialStartedAt,
	};
};

/**
 * The reverse trial starts at the first successful Instagram connection: stored once, never moved by a reconnect
 * (`at` = the earliest earlier connection when there is one, else now).
 */
export const markTrialStarted = async (userId: string, at: Date) => {
	await db
		.insert(subscriptions)
		.values({ userId, trialStartedAt: at })
		.onConflictDoUpdate({
			target: subscriptions.userId,
			set: {
				trialStartedAt: sql`coalesce(${subscriptions.trialStartedAt}, excluded.trial_started_at)`,
			},
		});
};

/** Founding seats in use: live founding subscriptions + cancelled ones whose paid period has not ended. */
export const countFoundingSeats = async (now = new Date()) => {
	const [row] = await db
		.select({ taken: sql<number>`count(*)::int` })
		.from(subscriptions)
		.where(
			and(
				eq(subscriptions.founding, true),
				or(
					inArray(subscriptions.status, [...LIVE_STATUSES]),
					and(
						inArray(subscriptions.status, ["canceled", "cancelled"]),
						gt(subscriptions.currentPeriodEnd, now),
					),
				),
			),
		);
	return Number(row?.taken ?? 0);
};
