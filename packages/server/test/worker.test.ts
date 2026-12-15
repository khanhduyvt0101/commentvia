import { afterAll, afterEach, beforeEach, expect, test } from "bun:test";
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
import { monthKey, recordComment, recordTap } from "../src/engine";
import { releaseHeld, runNightly } from "../src/housekeeping";
import {
	BRANDING_LINE,
	DEFAULT_PUBLIC_REPLY,
	TAP_PREFIX,
} from "../src/messages";
import { MESSAGE_TEXTS } from "../src/message-texts";
import { runSendTick } from "../src/worker";
import {
	authError,
	createAccount,
	createRule,
	DAY,
	fakeGraph,
	rateLimitError,
	TOKEN,
	tokenKey,
	uid,
	cleanupFixtures,
} from "./support/instagram";

// Essential flow: the send queue. The worker sends private replies with the account's own token through the Graph
// client (a fake here), paces per account, backs off on rate limits, marks expired connections; held comments are
// released on upgrade or expire after 7 days; tracked links redirect and record the open.
beforeEach(async () => {
	// One queue for the whole test database: start each test from an empty one.
	await db.delete(sendJobs);
});
afterAll(cleanupFixtures);
afterEach(() => {
	delete process.env.COMMENTVIA_TAP_FIRST;
});

const comment = (
	account: { igUserId: string },
	mediaId: string | null,
	at: Date,
	text = "outfit",
) =>
	recordComment(
		{
			igUserId: account.igUserId,
			commentId: uid("c"),
			text,
			mediaId: String(mediaId),
			fromId: uid("igsid"),
			fromUsername: "viewer",
			createdAt: at,
		},
		at,
	);

const eventById = async (id: string) => {
	const [row] = await db
		.select()
		.from(replyEvents)
		.where(eq(replyEvents.id, id));
	return row;
};

const eventId = (outcome: Awaited<ReturnType<typeof comment>>) =>
	"eventId" in outcome ? outcome.eventId : "";

test("sends the private reply with the tracked link (+ Free branding), counts usage, then the public reply", async () => {
	const now = new Date();
	const account = await createAccount({
		connectedAt: new Date(now.getTime() - 30 * DAY),
	});
	const rule = await createRule(account);
	const id = eventId(await comment(account, rule.mediaId, now));
	const graph = fakeGraph();

	expect(
		(await runSendTick({ client: graph.client, now, tokenKey })).sent,
	).toBe(1);
	const event = await eventById(id);
	expect(event?.status).toBe("sent");
	expect(event?.dmMessageId).toBe("mid_1");
	expect(event?.sentAt?.toISOString()).toBe(now.toISOString());
	const dm = graph.calls[0];
	expect(dm?.kind).toBe("private_reply");
	expect(dm?.token).toBe(TOKEN);
	expect(dm?.target).toBe(String(event?.commentId));
	expect(dm?.message?.text).toContain("Here is the outfit link:");
	expect(dm?.message?.text).toContain(`/l/${event?.linkCode}`);
	expect(dm?.message?.text).not.toContain("shop.example.com");
	expect(dm?.message?.text).toContain(BRANDING_LINE);
	const [usage] = await db
		.select()
		.from(usageMonthly)
		.where(eq(usageMonthly.igAccountId, account.id));
	expect([usage?.month, usage?.dmsSent]).toEqual([monthKey(now), 1]);

	await runSendTick({ client: graph.client, now, tokenKey });
	expect(graph.calls[1]).toMatchObject({
		kind: "public_reply",
		text: DEFAULT_PUBLIC_REPLY,
	});
	expect((await eventById(id))?.reply).toBe(DEFAULT_PUBLIC_REPLY);
	const [counted] = await db
		.select()
		.from(keywordRules)
		.where(eq(keywordRules.id, rule.id));
	expect(counted?.sent).toBe(1);

	// The tracked link: 302 to the rule link, first open recorded once.
	const tap = () =>
		handleRequest(new Request(`http://localhost:41412/l/${event?.linkCode}`));
	const first = await tap();
	expect(first.status).toBe(302);
	expect(first.headers.get("location")).toBe("https://shop.example.com/outfit");
	const opened = await eventById(id);
	expect(opened?.status).toBe("opened");
	await tap();
	expect((await eventById(id))?.openedAt?.toISOString()).toBe(
		opened?.openedAt?.toISOString(),
	);
	const [clicked] = await db
		.select()
		.from(keywordRules)
		.where(eq(keywordRules.id, rule.id));
	expect(clicked?.clicks).toBe(1);
	expect(
		(await handleRequest(new Request("http://localhost:41412/l/unknown-code")))
			.status,
	).toBe(404);
});

test("paces DMs per account: never more than perHour in any hour on a fake clock", async () => {
	const start = new Date("2027-05-01T00:00:00Z");
	const account = await createAccount({ connectedAt: start });
	const rule = await createRule(account);
	for (let i = 0; i < 30; i++) {
		await comment(account, rule.mediaId, start);
	}
	const graph = fakeGraph();
	const sentAt: number[] = [];
	const perHour = 10;
	for (let minute = 0; minute <= 150; minute += 1) {
		const now = new Date(start.getTime() + minute * 60_000);
		const before = graph.calls.filter((c) => c.kind === "private_reply").length;
		await runSendTick({ client: graph.client, now, tokenKey, perHour });
		const after = graph.calls.filter((c) => c.kind === "private_reply").length;
		for (let i = before; i < after; i++) sentAt.push(now.getTime());
	}
	expect(sentAt.length).toBeGreaterThanOrEqual(20);
	for (const at of sentAt) {
		const inHour = sentAt.filter((t) => t >= at && t < at + 3_600_000);
		expect(inHour.length).toBeLessThanOrEqual(perHour);
	}
});

test("an auth error marks the account needs_reconnect and the event failed: connection_expired", async () => {
	const now = new Date();
	const account = await createAccount();
	const rule = await createRule(account);
	const id = eventId(await comment(account, rule.mediaId, now));
	const graph = fakeGraph({ fail: authError });
	expect(
		(await runSendTick({ client: graph.client, now, tokenKey })).failed,
	).toBe(1);
	const event = await eventById(id);
	expect([event?.status, event?.reason]).toEqual([
		"failed",
		"connection_expired",
	]);
	const [row] = await db
		.select()
		.from(igAccounts)
		.where(eq(igAccounts.id, account.id));
	expect(row?.status).toBe("needs_reconnect");
	expect(
		await db.select().from(sendJobs).where(eq(sendJobs.replyEventId, id)),
	).toEqual([]);
});

test("rate limits back off and retry; other errors fail after 3 attempts", async () => {
	const now = new Date();
	const account = await createAccount();
	const rule = await createRule(account);
	const id = eventId(await comment(account, rule.mediaId, now));
	const limited = fakeGraph({ fail: rateLimitError });
	expect(
		(await runSendTick({ client: limited.client, now, tokenKey })).retried,
	).toBe(1);
	const [job] = await db
		.select()
		.from(sendJobs)
		.where(eq(sendJobs.replyEventId, id));
	expect(job?.runAfter.getTime()).toBeGreaterThan(now.getTime());
	expect((await eventById(id))?.reason).toBe("rate_limited_retrying");
	// Not due yet: nothing is claimed.
	expect(
		(await runSendTick({ client: limited.client, now, tokenKey })).retried,
	).toBe(0);

	const broken = fakeGraph({ fail: () => new Error("boom") });
	let at = now;
	for (let i = 0; i < 3; i++) {
		at = new Date(at.getTime() + 31 * 60_000);
		await runSendTick({ client: broken.client, now: at, tokenKey });
	}
	const event = await eventById(id);
	expect([event?.status, event?.reason]).toEqual(["failed", "instagram_error"]);
});

test("held comments: released as queued jobs on upgrade when younger than 7 days, else expired (and nightly)", async () => {
	const now = new Date("2027-06-20T12:00:00Z");
	const account = await createAccount({
		connectedAt: new Date(now.getTime() - 60 * DAY),
	});
	const rule = await createRule(account);
	const hold = async (ageDays: number) => {
		const at = new Date(now.getTime() - ageDays * DAY);
		const id = eventId(await comment(account, rule.mediaId, at));
		await db.delete(sendJobs).where(eq(sendJobs.replyEventId, id));
		await db
			.update(replyEvents)
			.set({ status: "held" })
			.where(eq(replyEvents.id, id));
		return id;
	};
	const young = await hold(2);
	const old = await hold(8);
	expect(await releaseHeld(account.userId, now)).toEqual({
		queued: 1,
		expired: 1,
	});
	expect((await eventById(young))?.status).toBe("queued");
	expect(
		(
			await db.select().from(sendJobs).where(eq(sendJobs.replyEventId, young))
		).map((job) => job.kind),
	).toEqual(["private_reply"]);
	expect((await eventById(old))?.status).toBe("expired");

	// Nightly: a held comment older than 7 days expires; rows past 90 days are purged.
	const stale = await hold(7.5);
	const ancient = await hold(91);
	await db
		.update(replyEvents)
		.set({ status: "sent" })
		.where(eq(replyEvents.id, ancient));
	await runNightly(now);
	expect((await eventById(stale))?.status).toBe("expired");
	expect(await eventById(ancient)).toBeUndefined();
});

test("Inbox Assist: tap-first private reply, the tap queues the link; non-followers get the follow prompt", async () => {
	process.env.COMMENTVIA_TAP_FIRST = "on";
	const now = new Date();
	const account = await createAccount({ connectedAt: now }); // trial = Pro
	const rule = await createRule(account, {
		inboxAssist: true,
		followersOnly: true,
	});
	const id = eventId(await comment(account, rule.mediaId, now));
	const graph = fakeGraph({ follows: false });
	await runSendTick({ client: graph.client, now, tokenKey });
	const reply = graph.calls.find((c) => c.kind === "private_reply");
	expect(reply?.message?.text).not.toContain("/l/");
	expect(reply?.message?.quickReplies?.[0]?.payload).toBe(`${TAP_PREFIX}${id}`);

	const igsid = uid("igsid");
	const tap = () =>
		recordTap(
			{
				igUserId: account.igUserId,
				senderId: igsid,
				payload: `${TAP_PREFIX}${id}`,
			},
			now,
		);
	expect(await tap()).toBe("queued");
	expect(await tap()).toBe("ignored"); // already waiting
	expect((await eventById(id))?.status).toBe("opened");
	await runSendTick({ client: graph.client, now, tokenKey });
	await runSendTick({ client: graph.client, now, tokenKey });
	const toPerson = graph.calls.filter((c) => c.target === igsid);
	expect(toPerson.map((c) => c.kind)).toEqual(["follow_check", "message"]);
	expect(toPerson[1]?.message?.text).toContain("Follow @creator.shop");

	// Unknown follow status: fail open, send the link, note follow_check_unknown.
	const unknown = fakeGraph({ follows: null });
	expect(await tap()).toBe("queued");
	await runSendTick({ client: unknown.client, now, tokenKey });
	const link = unknown.calls.find((c) => c.kind === "message");
	expect(link?.message?.text).toContain("/l/");
	expect((await eventById(id))?.reason).toBe("follow_check_unknown");
});

test("fixed texts (branding, default public reply) go out in the rule's saved language", async () => {
	const now = new Date();
	// Past the trial: the Free plan adds the branding line.
	const account = await createAccount({
		connectedAt: new Date(now.getTime() - 30 * DAY),
	});
	const rule = await createRule(account, {
		matchOptions: { ignoreAccents: true, allowTypos: true, dmLanguage: "vi" },
	});
	const id = eventId(await comment(account, rule.mediaId, now));
	const graph = fakeGraph();
	await runSendTick({ client: graph.client, now, tokenKey });
	await runSendTick({ client: graph.client, now, tokenKey });
	const dm = graph.calls[0]?.message?.text ?? "";
	expect(dm).toContain("Here is the outfit link:");
	expect(dm).toEndWith(MESSAGE_TEXTS.vi.branding);
	expect(graph.calls[1]).toMatchObject({
		kind: "public_reply",
		text: MESSAGE_TEXTS.vi.publicReply,
	});
	expect((await eventById(id))?.reply).toBe(MESSAGE_TEXTS.vi.publicReply);
});
