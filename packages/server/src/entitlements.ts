/**
 * Entitlements and usage of a user, for every procedure that checks a limit. The INPUT is built in ONE place,
 * `loadEntitlementInput`: billing (T5) extends it with the `subscriptions` row (plan, status, period end, comp,
 * trial start); the decision itself is `entitlementsFor` in `@commentvia/util`.
 */
import {
	type EntitlementInput,
	entitlementsFor,
	FOUNDING_SEATS,
} from "@commentvia/util";
import { and, count, eq, gte, inArray, min } from "drizzle-orm";
import { db } from "./db/client";
import { ownedEvent } from "./db/owned";
import { igAccounts, keywordRules, replyEvents } from "./db/schema";

export const loadEntitlementInput = async (
	userId: string,
	now = new Date(),
): Promise<EntitlementInput> => {
	// The reverse trial starts at the first Instagram connection (pricing.md §2).
	// T5: read `subscriptions.trial_started_at` first; `connected_at` moves on a reconnect.
	const [first] = await db
		.select({ connectedAt: min(igAccounts.connectedAt) })
		.from(igAccounts)
		.where(eq(igAccounts.userId, userId));
	const connectedAt = first?.connectedAt ?? null;
	return {
		// T5: plan, subscriptionStatus, currentPeriodEnd, compUntil from `subscriptions` (owner = plan "owner").
		plan: null,
		subscriptionStatus: null,
		currentPeriodEnd: null,
		compUntil: null,
		trialStartedAt: connectedAt ? new Date(connectedAt) : null,
		now,
	};
};

export const loadEntitlements = async (userId: string, now = new Date()) =>
	entitlementsFor(await loadEntitlementInput(userId, now));

const SENT_STATUSES = ["sent", "opened", "delivered"] as const;

/** DMs sent this calendar month (UTC) across the user's accounts. */
export const loadMonthUsage = async (
	userId: string,
	dmsLimit: number | null,
	now = new Date(),
) => {
	const monthStart = new Date(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
	);
	const [row] = await db
		.select({ sent: count() })
		.from(replyEvents)
		.leftJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
		.where(
			and(
				ownedEvent(userId),
				inArray(replyEvents.status, [...SENT_STATUSES]),
				gte(replyEvents.sentAt, monthStart),
			),
		);
	return {
		month: monthStart.toISOString().slice(0, 7),
		dmsSent: row?.sent ?? 0,
		dmsLimit,
	};
};

/**
 * Founding seats taken. PLACEHOLDER until billing (T5): there are no subscriptions yet, so 0 are taken.
 * T5 REPLACES this function's body with the count of active founding subscriptions; nothing else changes.
 */
export const countFoundingSeatsTaken = async (): Promise<number> => 0;

export const loadFoundingSeats = async () => {
	const taken = await countFoundingSeatsTaken();
	return {
		total: FOUNDING_SEATS,
		seatsLeft: Math.max(0, FOUNDING_SEATS - taken),
	};
};
