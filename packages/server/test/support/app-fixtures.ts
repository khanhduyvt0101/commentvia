import { randomBytes } from "node:crypto";
import { encryptToken } from "../../src/crypto";
import { db } from "../../src/db/client";
import { igAccounts, replyEvents } from "../../src/db/schema";

const DAY_MS = 86_400_000;

export const testTokenKey = randomBytes(32);
export const TEST_TOKEN = "IGAA-test-token-never-shown";

/**
 * A connected Instagram account for `userId`. The reverse trial counts from `connected_at`: `daysAgo` < 14 = Pro
 * trial, >= 14 = Free.
 */
export const connectAccount = async (
	userId: string,
	options: { daysAgo?: number; status?: "connected" | "needs_reconnect" } = {},
) => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const [row] = await db
		.insert(igAccounts)
		.values({
			id: `iga_${suffix}`,
			userId,
			igUserId: `ig_${suffix}`,
			username: `creator_${suffix}`,
			accessTokenEnc: encryptToken(TEST_TOKEN, testTokenKey),
			status: options.status ?? "connected",
			connectedAt: new Date(Date.now() - (options.daysAgo ?? 1) * DAY_MS),
		})
		.returning();
	if (!row) throw new Error("account insert failed");
	return row;
};

export const FREE = { daysAgo: 30 };
export const PRO_TRIAL = { daysAgo: 1 };

/** A Delivery Trail row `hoursAgo` hours old. */
export const addEvent = async (
	ruleId: string | null,
	igAccountId: string | null,
	options: {
		hoursAgo?: number;
		status?: typeof replyEvents.$inferInsert.status;
		reason?: string;
		viewer?: string;
		comment?: string;
		sentAt?: Date;
	} = {},
) => {
	const id = `ev_${crypto.randomUUID()}`;
	await db.insert(replyEvents).values({
		id,
		ruleId,
		igAccountId,
		commentId: `c_${id}`,
		viewer: options.viewer ?? "@viewer",
		comment: options.comment ?? "link please",
		reply: "Sent!",
		status: options.status ?? "sent",
		reason: options.reason ?? null,
		timeLabel: "",
		sentAt: options.sentAt ?? null,
		receivedAt: new Date(Date.now() - (options.hoursAgo ?? 0) * 3_600_000),
	});
	return id;
};

export const validRule = {
	keywords: ["link"],
	dmMessage: "Here is the link",
	dmLink: "https://shop.example.com/a",
};

/** The oRPC error `code` (or `status`) of a rejected call, or "ok". */
export const outcome = (promise: Promise<unknown>) =>
	promise
		.then(() => "ok")
		.catch(
			(caught: { code?: string; status?: number }) =>
				caught.code ?? String(caught.status),
		);
