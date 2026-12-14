import { expect, test } from "bun:test";
import {
	addEvent,
	connectAccount,
	FREE,
	outcome,
	PRO_TRIAL,
	validRule,
} from "./support/app-fixtures";
import { rpcClient, signUpUser } from "./support/users";

// Essential flow: the Delivery Trail and Tally show only the signed-in user's events, hide `no_match` rows by
// default, lock rows past the plan's visible window (Free 7 days) without their content, export CSV on Pro only,
// and never invent a delta when the previous period is empty.

const setUp = async (plan: { daysAgo: number }) => {
	const user = await signUpUser();
	const account = await connectAccount(user.id, plan);
	const client = rpcClient(user.cookie);
	const rule = await client.rule.create({ ...validRule, live: false });
	return { user, account, client, rule };
};

test("trail.* and tally.get need a session and never show another user's rows", async () => {
	const signedOut = rpcClient();
	expect(await outcome(signedOut.trail.list())).toBe("UNAUTHORIZED");
	expect(await outcome(signedOut.tally.get({ range: "7d" }))).toBe(
		"UNAUTHORIZED",
	);
	expect(await outcome(signedOut.trail.exportCsv())).toBe("UNAUTHORIZED");

	const a = await setUp(PRO_TRIAL);
	const b = await setUp(PRO_TRIAL);
	const eventB = await addEvent(b.rule.id, b.account.id, { viewer: "@bfan" });
	// A comment no rule matched has no rule: it belongs to B through B's account only.
	const noMatchB = await addEvent(null, b.account.id, {
		status: "skipped",
		reason: "no_match",
		viewer: "@bstranger",
	});
	expect((await a.client.trail.list({ includeNoMatch: true })).items).toEqual(
		[],
	);
	expect(await outcome(a.client.trail.get({ id: noMatchB }))).toBe("NOT_FOUND");
	expect(
		(await b.client.trail.list({ includeNoMatch: true })).items.map(
			(row) => row.handle,
		),
	).toContain("bstranger");
	expect(await outcome(a.client.trail.get({ id: eventB }))).toBe("NOT_FOUND");
	expect((await a.client.tally.get({ range: "7d" })).counts.matched).toBe(0);
	expect((await a.client.trail.exportCsv()).csv).not.toContain("bfan");

	const rowB = await b.client.trail.get({ id: eventB });
	expect(rowB.row.handle).toBe("bfan");
	expect(rowB.match).toEqual({
		keyword: "link",
		kind: "exact",
		start: 0,
		end: 4,
	});
});

test("trail.list: newest first, cursor pages, filters, no_match hidden by default", async () => {
	const { account, client, rule } = await setUp(PRO_TRIAL);
	for (let i = 0; i < 5; i += 1) {
		await addEvent(rule.id, account.id, { hoursAgo: i, viewer: `@fan${i}` });
	}
	await addEvent(rule.id, account.id, {
		status: "skipped",
		reason: "no_match",
		viewer: "@nomatch",
	});
	await addEvent(rule.id, account.id, { status: "held", viewer: "@heldfan" });

	const first = await client.trail.list({ limit: 4 });
	expect(first.items).toHaveLength(4);
	expect(first.nextCursor).not.toBeNull();
	const second = await client.trail.list({
		limit: 4,
		cursor: first.nextCursor ?? undefined,
	});
	const handles = [...first.items, ...second.items].map((row) => row.handle);
	expect(new Set(handles).size).toBe(6);
	expect(handles).not.toContain("nomatch");
	expect(second.nextCursor).toBeNull();

	expect(
		(await client.trail.list({ includeNoMatch: true })).items.map(
			(r) => r.handle,
		),
	).toContain("nomatch");
	expect(
		(await client.trail.list({ status: ["held"] })).items.map((r) => r.handle),
	).toEqual(["heldfan"]);
	expect(
		(await client.trail.list({ handle: "@FAN3" })).items.map((r) => r.handle),
	).toEqual(["fan3"]);
});

test("retention: on Free, rows older than 7 days are locked with no content", async () => {
	const { account, client, rule } = await setUp(FREE);
	await addEvent(rule.id, account.id, { hoursAgo: 1, viewer: "@recent" });
	const oldId = await addEvent(rule.id, account.id, {
		hoursAgo: 8 * 24,
		viewer: "@old",
		comment: "secret comment",
	});
	const page = await client.trail.list();
	expect(page.trailDays).toBe(7);
	const old = page.items.find((row) => row.id === oldId);
	expect(old?.locked).toBe(true);
	expect(old?.handle).toBeNull();
	expect(old?.comment).toBeNull();
	expect(JSON.stringify(page)).not.toContain("secret comment");
	expect(page.items.find((row) => row.handle === "recent")?.locked).toBe(false);

	const detail = await client.trail.get({ id: oldId });
	expect(detail.row.locked).toBe(true);
	expect(detail.match).toBeNull();
	expect(JSON.stringify(detail)).not.toContain("secret");
});

test("trail.exportCsv is Pro only; the CSV escapes quotes and formulas", async () => {
	const free = await setUp(FREE);
	const error = await free.client.trail.exportCsv().catch((caught) => caught);
	expect(error.code).toBe("pro_required");
	expect(error.data).toEqual({ feature: "export" });

	const pro = await setUp(PRO_TRIAL);
	await addEvent(pro.rule.id, pro.account.id, {
		viewer: "@fan",
		comment: '=HYPERLINK("x") link',
		status: "opened",
		sentAt: new Date(),
	});
	const { csv, rows, filename } = await pro.client.trail.exportCsv();
	expect(rows).toBe(1);
	expect(filename).toMatch(/^commentvia-trail-\d{4}-\d{2}-\d{2}\.csv$/);
	const [header, line] = csv.trim().split("\r\n");
	expect(header).toBe(
		"received_at,handle,comment,rule,status,reason,sent_at,opened_at",
	);
	expect(line).toContain(`"fan","'=HYPERLINK(""x"") link"`);
	expect(line).toContain('"opened"');
});

test("tally.get: counts by status; delta only when the previous period has data", async () => {
	const { account, client, rule } = await setUp(PRO_TRIAL);
	await addEvent(rule.id, account.id, { status: "sent" });
	await addEvent(rule.id, account.id, { status: "opened" });
	await addEvent(rule.id, account.id, { status: "held" });
	await addEvent(rule.id, account.id, {
		status: "skipped",
		reason: "no_match",
	});

	const today = await client.tally.get({ range: "today" });
	expect(today.counts).toMatchObject({
		matched: 3,
		sent: 1,
		opened: 1,
		held: 1,
	});
	expect(today.previous).toBeNull();
	expect(today.delta).toBeNull();
	const spark = today.rules.find((r) => r.id === rule.id)?.sparkline;
	expect(spark).toHaveLength(7);
	expect(spark?.[6]).toBe(3);

	// 10 days ago lies in the previous 7-day period.
	await addEvent(rule.id, account.id, { status: "sent", hoursAgo: 10 * 24 });
	const week = await client.tally.get({ range: "7d" });
	expect(week.counts.matched).toBe(3);
	expect(week.previous?.matched).toBe(1);
	expect(week.delta?.matched).toBe(2);
	expect(week.delta?.sent).toBe(0);
});
