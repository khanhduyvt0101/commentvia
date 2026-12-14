/**
 * Nightly housekeeping for the Delivery Trail (design-spec §6.1, §6.2): held comments older than 7 days expire
 * (Instagram no longer allows a private reply), and Trail rows past the 90-day retention are purged (their queued
 * jobs go with them). Started from `src/index.ts` only. `releaseHeld` turns a user's held comments into queued jobs
 * after an upgrade (called by billing, T5).
 */
import { HELD_DAYS, heldOutcome } from "@commentvia/util";
import { and, eq, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "./db/client";
import { igAccounts, replyEvents, sendJobs } from "./db/schema";
import { newId, newLinkCode } from "./engine";

const DAY_MS = 86_400_000;
export const RETENTION_DAYS = 90;

export const expireHeld = async (now = new Date()) => {
	const cutoff = new Date(now.getTime() - HELD_DAYS * DAY_MS);
	const rows = await db
		.update(replyEvents)
		.set({ status: "expired" })
		.where(
			and(
				eq(replyEvents.status, "held"),
				lt(
					sql`coalesce(${replyEvents.commentCreatedAt}, ${replyEvents.receivedAt})`,
					cutoff,
				),
			),
		)
		.returning({ id: replyEvents.id });
	return rows.length;
};

/** Deletes webhook-recorded Trail rows (ig_account_id set) older than the retention. */
export const purgeOldEvents = async (now = new Date()) => {
	const rows = await db
		.delete(replyEvents)
		.where(
			and(
				isNotNull(replyEvents.igAccountId),
				lt(
					replyEvents.receivedAt,
					new Date(now.getTime() - RETENTION_DAYS * DAY_MS),
				),
			),
		)
		.returning({ id: replyEvents.id });
	return rows.length;
};

export const runNightly = async (now = new Date()) => ({
	expired: await expireHeld(now),
	purged: await purgeOldEvents(now),
});

/** In-process nightly job (first run 5 minutes after start, then every 24 h). Returns a stop function. */
export const startNightlyJob = (
	onError: (error: unknown) => void = console.warn,
) => {
	const run = () => {
		runNightly().catch(onError);
	};
	const first = setTimeout(run, 5 * 60 * 1000);
	const daily = setInterval(run, DAY_MS);
	return () => {
		clearTimeout(first);
		clearInterval(daily);
	};
};

/**
 * After an upgrade (T5): the user's held comments younger than 7 days become queued (paced by the worker); older
 * ones expire, since Instagram no longer allows a private reply.
 */
export const releaseHeld = async (userId: string, now = new Date()) => {
	const held = await db
		.select({
			id: replyEvents.id,
			igAccountId: replyEvents.igAccountId,
			commentCreatedAt: replyEvents.commentCreatedAt,
			receivedAt: replyEvents.receivedAt,
		})
		.from(replyEvents)
		.innerJoin(igAccounts, eq(replyEvents.igAccountId, igAccounts.id))
		.where(and(eq(igAccounts.userId, userId), eq(replyEvents.status, "held")))
		.orderBy(replyEvents.receivedAt);
	let queued = 0;
	let expired = 0;
	for (const event of held) {
		const outcome = heldOutcome({
			commentCreatedAt: event.commentCreatedAt ?? event.receivedAt,
			now,
		});
		await db.transaction(async (tx) => {
			if (outcome === "expire" || !event.igAccountId) {
				await tx
					.update(replyEvents)
					.set({ status: "expired" })
					.where(eq(replyEvents.id, event.id));
				expired += 1;
				return;
			}
			await tx
				.update(replyEvents)
				.set({ status: "queued", queuedAt: now, linkCode: newLinkCode() })
				.where(eq(replyEvents.id, event.id));
			await tx.insert(sendJobs).values({
				id: newId("job"),
				igAccountId: event.igAccountId,
				replyEventId: event.id,
				kind: "private_reply",
				runAfter: now,
			});
			queued += 1;
		});
	}
	return { queued, expired };
};
