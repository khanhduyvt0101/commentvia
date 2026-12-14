import { randomBytes } from "node:crypto";
import { afterEach, expect, spyOn, test } from "bun:test";
import { getDefaultApiBaseUrl } from "@commentvia/util";
import { eq, sql } from "drizzle-orm";
import { compInvited } from "../scripts/comp-invited";
import { handleRequest } from "../src/app";
import { db } from "../src/db/client";
import { subscriptions } from "../src/db/schema";
import { connectAccount, FREE } from "./support/app-fixtures";
import { clearBillingEnv, DAY, reasonOf } from "./support/polar";
import { rpcClient, signUpUser } from "./support/users";

// Money: who is Pro. Precedence owner > subscription > comp > trial > free through account.get, the reverse trial
// frozen at the first Instagram connection (a reconnect never restarts it), the launch comp script.
const api = getDefaultApiBaseUrl();
afterEach(clearBillingEnv);

test("entitlement precedence through account.get: owner > subscription > comp > trial > free", async () => {
	const owner = await signUpUser();
	const paid = await signUpUser();
	const comp = await signUpUser();
	const trial = await signUpUser();
	const free = await signUpUser();
	const users = [owner, paid, comp, trial, free];
	const future = new Date(Date.now() + 30 * DAY);
	// Every account's trial is over except `trial`'s (first connection yesterday).
	for (const user of users) {
		await connectAccount(user.id, user === trial ? { daysAgo: 1 } : FREE);
	}
	await db.insert(subscriptions).values([
		// Owner beats a running subscription and a comp.
		{ userId: owner.id, plan: "owner", status: "active", compUntil: future },
		{
			userId: paid.id,
			plan: "pro_yearly",
			status: "active",
			compUntil: future,
		},
		{
			userId: comp.id,
			compUntil: future,
			trialStartedAt: new Date(Date.now() - DAY),
		},
		{ userId: free.id, compUntil: new Date(Date.now() - DAY) },
	]);
	expect(await reasonOf(owner.cookie)).toBe("owner");
	expect(await reasonOf(paid.cookie)).toBe("subscription");
	expect(await reasonOf(comp.cookie)).toBe("comp");
	expect(await reasonOf(trial.cookie)).toBe("trial");
	expect(await reasonOf(free.cookie)).toBe("free");

	// OWNER_EMAIL makes that account the owner without a row change.
	const [row] = (
		await db.execute<{ email: string }>(
			sql`select email from "user" where id = ${free.id}`,
		)
	).rows;
	process.env.OWNER_EMAIL = row?.email.toUpperCase();
	expect(await reasonOf(free.cookie)).toBe("owner");
});

test("the reverse trial starts at the first Instagram connection and a reconnect never restarts it", async () => {
	process.env.META_APP_ID = "ig-app-id";
	process.env.META_APP_SECRET = "meta-test-secret";
	process.env.COMMENTVIA_TOKEN_KEY = randomBytes(32).toString("base64");
	const user = await signUpUser();
	const igUserId = `1784${Date.now()}`;
	const spy = spyOn(globalThis, "fetch").mockImplementation((async (
		input: string | URL | Request,
	) => {
		const url = new URL(input instanceof Request ? input.url : String(input));
		if (url.host === "api.instagram.com") {
			return Response.json({
				data: [{ access_token: "short", user_id: igUserId }],
			});
		}
		if (url.pathname === "/access_token") {
			return Response.json({ access_token: "long", expires_in: 5184000 });
		}
		if (url.pathname.endsWith("/me")) {
			return Response.json({
				user_id: igUserId,
				username: "creator",
				id: "scoped",
			});
		}
		return Response.json({ success: true });
	}) as typeof fetch);
	const connect = async () => {
		const { state } = await rpcClient(user.cookie).metaConnection();
		const response = await handleRequest(
			new Request(
				`${api}/meta/oauth/callback?code=c&state=${encodeURIComponent(String(state))}`,
				{ headers: { cookie: user.cookie } },
			),
		);
		expect(response.headers.get("location")).not.toContain("error=");
	};
	try {
		await connect();
		const [first] = await db
			.select()
			.from(subscriptions)
			.where(eq(subscriptions.userId, user.id));
		expect(first?.trialStartedAt).toBeInstanceOf(Date);
		// Ten days later the user reconnects: still 4 days of trial, not 14.
		const tenDaysAgo = new Date(Date.now() - 10 * DAY);
		await db
			.update(subscriptions)
			.set({ trialStartedAt: tenDaysAgo })
			.where(eq(subscriptions.userId, user.id));
		await connect();
		const [after] = await db
			.select()
			.from(subscriptions)
			.where(eq(subscriptions.userId, user.id));
		expect(after?.trialStartedAt?.getTime()).toBe(tenDaysAgo.getTime());
		const account = await rpcClient(user.cookie).account.get();
		expect(account.entitlements).toMatchObject({
			reason: "trial",
			trialDaysLeft: 4,
		});
	} finally {
		spy.mockRestore();
	}
});

test("comp-invited: dry run changes nothing; a run comps accounts without a plan once; the owner flag sets owner", async () => {
	const invited = await signUpUser();
	const paid = await signUpUser();
	await db
		.insert(subscriptions)
		.values({ userId: paid.id, plan: "pro_monthly", status: "active" });
	const now = new Date("2031-01-15T00:00:00Z");
	const until = new Date("2032-01-15T00:00:00Z");
	try {
		const dry = await compInvited({ dryRun: true, now });
		expect(dry.comped).toBeGreaterThan(0);
		expect(await reasonOf(invited.cookie)).toBe("free");

		const run = await compInvited({ dryRun: false, now });
		expect(run.comped).toBe(dry.comped);
		const [row] = await db
			.select()
			.from(subscriptions)
			.where(eq(subscriptions.userId, invited.id));
		expect(row?.compUntil?.getTime()).toBe(until.getTime());
		const [paidRow] = await db
			.select()
			.from(subscriptions)
			.where(eq(subscriptions.userId, paid.id));
		expect(paidRow?.compUntil).toBeNull();
		expect((await compInvited({ dryRun: false, now })).comped).toBe(0);

		const email = (
			await db.execute<{ email: string }>(
				sql`select email from "user" where id = ${paid.id}`,
			)
		).rows[0]?.email;
		expect(
			(await compInvited({ dryRun: false, now, ownerEmail: email })).owner,
		).toBe("set");
		expect(await reasonOf(paid.cookie)).toBe("owner");
	} finally {
		// Other test files share this database: drop the far-future comps again.
		await db
			.update(subscriptions)
			.set({ compUntil: null })
			.where(eq(subscriptions.compUntil, until));
	}
});
