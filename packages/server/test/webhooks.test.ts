import { afterAll, afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { eq } from "drizzle-orm";
import { handleRequest } from "../src/app";
import { db } from "../src/db/client";
import {
	igAccounts,
	keywordRules,
	replyEvents,
	sendJobs,
	usageMonthly,
} from "../src/db/schema";
import { monthKey } from "../src/engine";
import { type GraphReader, setGraphReader } from "../src/graph-client";
import { InstagramApiError } from "../src/instagram";
import { handleInstagramWebhook } from "../src/webhooks";
import {
	commentBody,
	createAccount,
	createRule,
	DAY,
	SECRET,
	TOKEN,
	tokenKey,
	uid,
	webhookRequest,
	cleanupFixtures,
} from "./support/instagram";

// Essential flow: Instagram comment webhooks. Only signed events are processed; each comment is recorded once with
// its outcome (queued, held, skipped with a reason); the Free cap (send, one forgiven month, hold) is applied.
beforeEach(() => {
	process.env.META_APP_SECRET = SECRET;
});
afterAll(cleanupFixtures);
afterEach(() => {
	delete process.env.META_APP_SECRET;
	delete process.env.COMMENTVIA_TOKEN_KEY;
	setGraphReader();
});

const eventFor = async (commentId: string) => {
	const [row] = await db
		.select()
		.from(replyEvents)
		.where(eq(replyEvents.commentId, commentId));
	return row;
};

const jobsFor = (eventId: string) =>
	db.select().from(sendJobs).where(eq(sendJobs.replyEventId, eventId));

test("unsigned, badly signed and unconfigured webhooks are rejected and nothing is recorded", async () => {
	const account = await createAccount();
	const rule = await createRule(account);
	const body = commentBody(account.igUserId, {
		id: uid("c"),
		text: "outfit",
		mediaId: String(rule.mediaId),
	});
	const commentId = body.entry[0]?.changes[0]?.value.id as string;

	expect((await handleRequest(webhookRequest(body, null))).status).toBe(401);
	expect(
		(await handleRequest(webhookRequest(body, `sha256=${"0".repeat(64)}`)))
			.status,
	).toBe(403);
	expect(
		(await handleRequest(webhookRequest(body, "sha256=short"))).status,
	).toBe(403);
	delete process.env.META_APP_SECRET;
	expect((await handleRequest(webhookRequest(body))).status).toBe(503);
	expect(await eventFor(commentId)).toBeUndefined();

	process.env.META_APP_SECRET = SECRET;
	const ok = await handleRequest(webhookRequest(body));
	expect(ok.status).toBe(200);
	const event = await eventFor(commentId);
	expect(event?.status).toBe("queued");
	expect(event?.ruleId).toBe(rule.id);
	expect(event?.matchKind).toBe("exact");
	expect(event?.linkCode).toBeTruthy();
	expect((await jobsFor(String(event?.id))).map((job) => job.kind)).toEqual([
		"private_reply",
	]);
	const [touched] = await db
		.select()
		.from(igAccounts)
		.where(eq(igAccounts.id, account.id));
	expect(touched?.lastWebhookAt).not.toBeNull();
});

test("a redelivered comment is recorded once; own comments, no match and paused rules are skipped", async () => {
	const account = await createAccount();
	const rule = await createRule(account);
	const media = String(rule.mediaId);
	const body = commentBody(account.igUserId, {
		text: "OUTFITS pls",
		mediaId: media,
	});
	const commentId = body.entry[0]?.changes[0]?.value.id as string;
	await handleInstagramWebhook(webhookRequest(body));
	await handleInstagramWebhook(webhookRequest(body));
	const rows = await db
		.select()
		.from(replyEvents)
		.where(eq(replyEvents.commentId, commentId));
	expect(rows).toHaveLength(1);
	expect(await jobsFor(String(rows[0]?.id))).toHaveLength(1);

	const own = commentBody(account.igUserId, {
		text: "outfit",
		mediaId: media,
		fromId: account.igUserId,
	});
	await handleInstagramWebhook(webhookRequest(own));
	const ownEvent = await eventFor(own.entry[0]?.changes[0]?.value.id as string);
	expect([ownEvent?.status, ownEvent?.reason]).toEqual([
		"skipped",
		"own_comment",
	]);

	const miss = commentBody(account.igUserId, {
		text: "love it",
		mediaId: media,
	});
	await handleInstagramWebhook(webhookRequest(miss));
	const missEvent = await eventFor(
		miss.entry[0]?.changes[0]?.value.id as string,
	);
	expect([missEvent?.status, missEvent?.reason, missEvent?.ruleId]).toEqual([
		"skipped",
		"no_match",
		null,
	]);
	expect(await jobsFor(String(missEvent?.id))).toHaveLength(0);

	// The same person commenting again on the same rule is not DMed twice.
	const again = commentBody(account.igUserId, {
		text: "outfit",
		mediaId: media,
		fromId: String(body.entry[0]?.changes[0]?.value.from.id),
	});
	await handleInstagramWebhook(webhookRequest(again));
	expect(
		(await eventFor(again.entry[0]?.changes[0]?.value.id as string))?.reason,
	).toBe("duplicate_commenter");

	const paused = await createRule(account, { status: "paused" });
	const toPaused = commentBody(account.igUserId, {
		text: "outfit",
		mediaId: String(paused.mediaId),
	});
	await handleInstagramWebhook(webhookRequest(toPaused));
	expect(
		(await eventFor(toPaused.entry[0]?.changes[0]?.value.id as string))?.reason,
	).toBe("rule_paused");
});

test("comments for an unknown account are ignored", async () => {
	const body = commentBody(uid("999"), { text: "outfit", mediaId: "m" });
	const response = await handleInstagramWebhook(webhookRequest(body));
	expect(response.status).toBe(200);
	expect(
		await eventFor(body.entry[0]?.changes[0]?.value.id as string),
	).toBeUndefined();
});

test("Free cap through the handler: send under the cap, one forgiven month, then hold", async () => {
	// Connected 30 days ago: the 14-day trial is over, so the account is on the Free plan (1,000 DMs/month).
	const now = new Date("2027-03-10T12:00:00Z");
	const account = await createAccount({
		connectedAt: new Date(now.getTime() - 30 * DAY),
	});
	const rule = await createRule(account);
	const send = async (at: Date) => {
		const body = commentBody(account.igUserId, {
			text: "outfit",
			mediaId: String(rule.mediaId),
		});
		expect(
			(await handleInstagramWebhook(webhookRequest(body), at)).status,
		).toBe(200);
		return eventFor(body.entry[0]?.changes[0]?.value.id as string);
	};
	const usage = () =>
		db
			.select()
			.from(usageMonthly)
			.where(eq(usageMonthly.igAccountId, account.id));

	expect((await send(now))?.status).toBe("queued");

	// Over the cap for the first time: the rest of the month is forgiven (sent), recorded once.
	await db.delete(sendJobs).where(eq(sendJobs.igAccountId, account.id));
	await db
		.insert(usageMonthly)
		.values({ igAccountId: account.id, month: monthKey(now), dmsSent: 1000 });
	expect((await send(now))?.status).toBe("queued");
	const forgivenAt = (await usage())[0]?.forgivenAt;
	expect(forgivenAt?.toISOString()).toBe(now.toISOString());
	const later = new Date(now.getTime() + DAY);
	expect((await send(later))?.status).toBe("queued");
	expect((await usage())[0]?.forgivenAt?.toISOString()).toBe(now.toISOString());

	// Next month, over the cap again: the forgiveness was used, so comments are held (nothing queued).
	const nextMonth = new Date("2027-04-12T12:00:00Z");
	await db.insert(usageMonthly).values({
		igAccountId: account.id,
		month: monthKey(nextMonth),
		dmsSent: 1000,
	});
	const held = await send(nextMonth);
	expect(held?.status).toBe("held");
	expect(await jobsFor(String(held?.id))).toHaveLength(0);

	// Pro (trial) accounts are never capped.
	const trial = await createAccount({ connectedAt: nextMonth });
	const trialRule = await createRule(trial);
	await db.insert(usageMonthly).values({
		igAccountId: trial.id,
		month: monthKey(nextMonth),
		dmsSent: 5000,
	});
	const body = commentBody(trial.igUserId, {
		text: "outfit",
		mediaId: String(trialRule.mediaId),
	});
	await handleInstagramWebhook(webhookRequest(body), nextMonth);
	expect(
		(await eventFor(body.entry[0]?.changes[0]?.value.id as string))?.status,
	).toBe("queued");
});

test("a next-post rule binds to the first new media after it was armed", async () => {
	const now = new Date();
	const account = await createAccount({ connectedAt: now });
	const old = uid("media_old_");
	// A comment on an older post arrived before the rule was armed.
	await handleInstagramWebhook(
		webhookRequest(
			commentBody(account.igUserId, { text: "hello", mediaId: old }),
		),
		new Date(now.getTime() - DAY),
	);
	const rule = await createRule(account, {
		mediaId: null,
		nextPost: true,
		armedAt: now,
	});
	const onOld = commentBody(account.igUserId, { text: "outfit", mediaId: old });
	await handleInstagramWebhook(webhookRequest(onOld), now);
	expect(
		(await eventFor(onOld.entry[0]?.changes[0]?.value.id as string))?.reason,
	).toBe("no_match");
	const fresh = uid("media_new_");
	const onNew = commentBody(account.igUserId, {
		text: "outfit",
		mediaId: fresh,
	});
	await handleInstagramWebhook(webhookRequest(onNew), now);
	expect(
		(await eventFor(onNew.entry[0]?.changes[0]?.value.id as string))?.status,
	).toBe("queued");
	const [bound] = await db
		.select()
		.from(keywordRules)
		.where(eq(keywordRules.id, rule.id));
	expect(bound?.mediaId).toBe(fresh);
});

/** Fake Instagram for next-post binding: publish times per media id, or an error for every call. */
const fakeMediaTimes = (times: Record<string, Date>, failWith?: Error) => {
	process.env.COMMENTVIA_TOKEN_KEY = tokenKey.toString("base64");
	const calls: { token: string; mediaId: string }[] = [];
	const reader: GraphReader = {
		listMedia: async () => [],
		listComments: async () => [],
		async mediaTimestamp({ token, mediaId }) {
			calls.push({ token, mediaId });
			if (failWith) throw failWith;
			return times[mediaId] ?? null;
		},
	};
	setGraphReader(reader);
	return calls;
};

const boundMedia = async (ruleId: string) => {
	const [row] = await db
		.select({ mediaId: keywordRules.mediaId })
		.from(keywordRules)
		.where(eq(keywordRules.id, ruleId));
	return row?.mediaId;
};

const commentOn = async (
	account: { igUserId: string },
	mediaId: string,
	at: Date,
) => {
	const body = commentBody(account.igUserId, { text: "outfit", mediaId });
	await handleInstagramWebhook(webhookRequest(body), at);
	return eventFor(body.entry[0]?.changes[0]?.value.id as string);
};

test("next-post binding uses the media publish time: an old post's first comment after arming does not bind", async () => {
	const now = new Date();
	const account = await createAccount({ connectedAt: now });
	const rule = await createRule(account, {
		mediaId: null,
		nextPost: true,
		armedAt: now,
	});
	const old = uid("media_old_");
	const fresh = uid("media_new_");
	const calls = fakeMediaTimes({
		[old]: new Date(now.getTime() - DAY),
		[fresh]: new Date(now.getTime() + 60_000),
	});

	// The heuristic alone would bind the old post here (no comment on it was ever recorded).
	expect((await commentOn(account, old, now))?.reason).toBe("no_match");
	expect(await boundMedia(rule.id)).toBeNull();
	// A second comment on the same old post reuses the remembered publish time.
	await commentOn(account, old, now);
	expect(calls.filter((call) => call.mediaId === old)).toHaveLength(1);
	expect(calls[0]?.token).toBe(TOKEN);

	expect((await commentOn(account, fresh, now))?.status).toBe("queued");
	expect(await boundMedia(rule.id)).toBe(fresh);
});

test("next-post binding falls back to the comment heuristic on a Graph error and logs why", async () => {
	const now = new Date();
	const account = await createAccount({ connectedAt: now });
	const rule = await createRule(account, {
		mediaId: null,
		nextPost: true,
		armedAt: now,
	});
	fakeMediaTimes({}, new InstagramApiError("media_timestamp", 500, false));
	const warn = spyOn(console, "warn").mockImplementation(() => {});
	try {
		const fresh = uid("media_new_");
		expect((await commentOn(account, fresh, now))?.status).toBe("queued");
		expect(await boundMedia(rule.id)).toBe(fresh);
		const logged = warn.mock.calls.map((args) => String(args[0]));
		expect(
			logged.some(
				(line) =>
					line.includes("next_post_bind_fallback") &&
					line.includes("graph_error:media_timestamp:500"),
			),
		).toBe(true);
		expect(logged.join("\n")).not.toContain(TOKEN);
	} finally {
		warn.mockRestore();
	}
});
