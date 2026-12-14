/**
 * Fixtures for the comment engine tests: a connected Instagram account with an encrypted token, a rule, a signed
 * webhook request and a fake Graph client (records every call; no live HTTP).
 */
import { randomBytes } from "node:crypto";
import { inArray, like } from "drizzle-orm";
import { getDefaultApiBaseUrl } from "@commentvia/util";
import { encryptToken } from "../../src/crypto";
import { db } from "../../src/db/client";
import { igAccounts, keywordRules, replyEvents } from "../../src/db/schema";
import type { GraphClient, OutgoingMessage } from "../../src/graph-client";
import { InstagramApiError } from "../../src/instagram";
import { signPayload } from "../../src/webhooks";

export const DAY = 86_400_000;
export const SECRET = "meta-webhook-test-secret";
export const TOKEN = "IGAA-account-token-never-logged";
export const tokenKey = randomBytes(32);

/** Prefix of fixture user ids: `cleanupFixtures` deletes exactly these rows. */
const FIXTURE_USER = "fixture_user_";

let seq = 0;
export const uid = (prefix: string) => {
	seq += 1;
	return `${prefix}${Date.now()}${seq}${Math.floor(Math.random() * 1000)}`;
};

export const createAccount = async (
	options: {
		connectedAt?: Date;
		status?: "connected" | "needs_reconnect";
	} = {},
) => {
	const userId = uid(FIXTURE_USER);
	const [account] = await db
		.insert(igAccounts)
		.values({
			id: uid("iga_"),
			userId,
			igUserId: uid("1784"),
			username: "creator.shop",
			accessTokenEnc: encryptToken(TOKEN, tokenKey),
			status: options.status ?? "connected",
			connectedAt: options.connectedAt ?? new Date(),
		})
		.returning();
	if (!account) throw new Error("account insert failed");
	return account;
};

export const createRule = async (
	account: { id: string; userId: string },
	overrides: Partial<typeof keywordRules.$inferInsert> = {},
) => {
	const [rule] = await db
		.insert(keywordRules)
		.values({
			id: uid("rule_"),
			name: "Outfit",
			postUrl: "https://www.instagram.com/p/test/",
			keyword: "outfit",
			keywords: ["outfit"],
			dmLink: "https://shop.example.com/outfit",
			dmMessage: "Here is the outfit link:",
			publicReply: "",
			userId: account.userId,
			igAccountId: account.id,
			mediaId: uid("media_"),
			...overrides,
		})
		.returning();
	if (!rule) throw new Error("rule insert failed");
	return rule;
};

export const commentBody = (
	igUserId: string,
	value: {
		id?: string;
		text: string;
		mediaId: string;
		fromId?: string;
		username?: string;
	},
) => ({
	object: "instagram",
	entry: [
		{
			id: igUserId,
			time: Math.floor(Date.now() / 1000),
			changes: [
				{
					field: "comments",
					value: {
						id: value.id ?? uid("c"),
						text: value.text,
						from: {
							id: value.fromId ?? uid("igsid"),
							username: value.username ?? "viewer",
						},
						media: { id: value.mediaId },
					},
				},
			],
		},
	],
});

export const webhookRequest = (
	body: unknown,
	signature: string | null | "sign" = "sign",
) => {
	const raw = JSON.stringify(body);
	const headers: Record<string, string> = {
		"content-type": "application/json",
	};
	if (signature === "sign") {
		headers["x-hub-signature-256"] = signPayload(raw, SECRET);
	} else if (signature) {
		headers["x-hub-signature-256"] = signature;
	}
	return new Request(`${getDefaultApiBaseUrl()}/webhooks/instagram`, {
		method: "POST",
		headers,
		body: raw,
	});
};

export type GraphCall = {
	kind: "private_reply" | "message" | "public_reply" | "follow_check";
	token: string;
	target: string;
	message?: OutgoingMessage;
	text?: string;
};

/** Fake Graph client: records calls; `fail` makes the next calls throw the given error. */
export const fakeGraph = (
	options: { follows?: boolean | null; fail?: () => Error | undefined } = {},
) => {
	const calls: GraphCall[] = [];
	const maybeFail = () => {
		const error = options.fail?.();
		if (error) throw error;
	};
	const client: GraphClient = {
		async sendPrivateReply({ token, commentId, message }) {
			maybeFail();
			calls.push({ kind: "private_reply", token, target: commentId, message });
			return { messageId: `mid_${calls.length}` };
		},
		async sendMessage({ token, recipientId, message }) {
			maybeFail();
			calls.push({ kind: "message", token, target: recipientId, message });
			return { messageId: `mid_${calls.length}` };
		},
		async replyToComment({ token, commentId, text }) {
			calls.push({ kind: "public_reply", token, target: commentId, text });
			return { id: `reply_${calls.length}` };
		},
		async isFollower({ token, igsid }) {
			calls.push({ kind: "follow_check", token, target: igsid });
			return options.follows ?? null;
		},
	};
	return { client, calls };
};

export const authError = () =>
	new InstagramApiError("private_reply", 400, true, false, 190);
export const rateLimitError = () =>
	new InstagramApiError("private_reply", 400, false, true, 613);

/**
 * Deletes every row the fixtures created (accounts cascade to jobs and usage). Call in `afterAll`: other test files
 * (seed.test.ts) expect a database without user rules.
 */
export const cleanupFixtures = async () => {
	const accounts = await db
		.select({ id: igAccounts.id })
		.from(igAccounts)
		.where(like(igAccounts.userId, `${FIXTURE_USER}%`));
	const ids = accounts.map((account) => account.id);
	if (ids.length) {
		await db.delete(replyEvents).where(inArray(replyEvents.igAccountId, ids));
	}
	await db
		.delete(keywordRules)
		.where(like(keywordRules.userId, `${FIXTURE_USER}%`));
	await db
		.delete(igAccounts)
		.where(like(igAccounts.userId, `${FIXTURE_USER}%`));
};
