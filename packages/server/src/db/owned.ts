/**
 * Tenancy helpers for the app procedures. A reply event belongs to a user through its connected account
 * (`reply_events.ig_account_id`) or through its rule (old rows have no account id). Queries that use `ownedEvent`
 * must LEFT JOIN `keyword_rules` on `reply_events.rule_id`.
 */
import { and, eq, inArray, or } from "drizzle-orm";
import { appError } from "../app-errors";
import { db } from "./client";
import { igAccounts, keywordRules, replyEvents } from "./schema";

const accountIdsOf = (userId: string) =>
	db
		.select({ id: igAccounts.id })
		.from(igAccounts)
		.where(eq(igAccounts.userId, userId));

/** SQL condition: the event is the user's (requires `leftJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))`). */
export const ownedEvent = (userId: string) =>
	or(
		inArray(replyEvents.igAccountId, accountIdsOf(userId)),
		eq(keywordRules.userId, userId),
	);

/**
 * The account a call works on: the given id when it is the user's, else the first connected one. No account =
 * `not_connected`; another user's id is treated like an unknown one (also `not_connected`).
 */
export const pickAccount = async (userId: string, igAccountId?: string) => {
	const rows = await db
		.select()
		.from(igAccounts)
		.where(
			igAccountId
				? and(eq(igAccounts.userId, userId), eq(igAccounts.id, igAccountId))
				: eq(igAccounts.userId, userId),
		)
		.orderBy(igAccounts.connectedAt)
		.limit(1);
	const account = rows[0];
	if (!account) {
		throw appError("not_connected");
	}
	return account;
};
