import { expect, test } from "bun:test";
import { getDefaultApiBaseUrl } from "@commentvia/util";
import { db } from "../src/db/client";
import { keywordRules, replyEvents } from "../src/db/schema";
import { rpcClient, signUpUser } from "./support/users";

// Essential flow: the app's oRPC client calls the API router at /rpc; bad input is refused with 400. Tenancy: rules,
// dashboard and connections need a session (401 without) and only ever show the signed-in user's own rows.
const rule = (id: string, userId: string | null, sent: number) => ({
	id,
	userId,
	name: `Rule ${id}`,
	postUrl: "https://www.instagram.com/p/test/",
	keyword: "link",
	keywords: ["link"],
	dmLink: "https://example.com/link",
	dmMessage: "Here is the link",
	publicReply: "Sent!",
	sent,
	clicks: 1,
});

const statusOf = (promise: Promise<unknown>) =>
	promise
		.then(() => 200)
		.catch((caught: { status?: number }) => caught.status ?? 0);

test("signed out: health and readiness answer, user data is 401", async () => {
	const client = rpcClient();
	expect((await client.health()).service).toBe("commentvia-api");
	expect(await statusOf(client.dashboard({ range: "7d" }))).toBe(401);
	expect(await statusOf(client.rules())).toBe(401);
	expect(await statusOf(client.metaConnection())).toBe(401);
	expect(await statusOf(client.connections.list())).toBe(401);
	expect(
		await statusOf(rpcClient("commentvia.session_token=forged").rules()),
	).toBe(401);
});

test("user A cannot read user B's rules or events; demo rows (no user) are hidden from both", async () => {
	const a = await signUpUser();
	const b = await signUpUser();
	const suffix = crypto.randomUUID().slice(0, 8);
	await db
		.insert(keywordRules)
		.values([
			rule(`a1_${suffix}`, a.id, 5),
			rule(`a2_${suffix}`, a.id, 3),
			rule(`b1_${suffix}`, b.id, 9),
			rule(`none_${suffix}`, null, 99),
		]);
	await db.insert(replyEvents).values([
		{
			id: `ev_b_${suffix}`,
			ruleId: `b1_${suffix}`,
			viewer: "@someone",
			comment: "link",
			reply: "Sent!",
			timeLabel: "now",
		},
	]);

	const clientA = rpcClient(a.cookie);
	const clientB = rpcClient(b.cookie);
	expect((await clientA.rules()).map((r) => r.id)).toEqual([
		`a1_${suffix}`,
		`a2_${suffix}`,
	]);
	expect((await clientB.rules()).map((r) => r.id)).toEqual([`b1_${suffix}`]);

	const dashboardA = await clientA.dashboard({ range: "7d" });
	expect(dashboardA.range).toBe("7d");
	expect(dashboardA.rules.map((r) => r.id).sort()).toEqual([
		`a1_${suffix}`,
		`a2_${suffix}`,
	]);
	expect(dashboardA.queue).toEqual([]);
	expect(dashboardA.metrics[0]?.value).toBe(8);
	expect(dashboardA.activity.reduce((sum, p) => sum + p.comments, 0)).toBe(0);

	const dashboardB = await clientB.dashboard({ range: "7d" });
	expect(dashboardB.queue.map((q) => q.id)).toEqual([`ev_b_${suffix}`]);
	expect(dashboardB.activity).toHaveLength(7);
	expect(dashboardB.activity.reduce((sum, p) => sum + p.comments, 0)).toBe(1);

	expect((await clientA.connections.list()).accounts).toEqual([]);
});

test("platform readiness keeps the OAuth callback paths", async () => {
	const readiness = await rpcClient().platformReadiness();
	const api = getDefaultApiBaseUrl();
	expect(readiness.google.redirectUri).toBe(`${api}/api/auth/callback/google`);
	expect(readiness.meta.authRedirectUri).toBe(
		`${api}/api/auth/callback/facebook`,
	);
	expect(readiness.meta.connectionRedirectUri).toBe(
		`${api}/meta/oauth/callback`,
	);
	expect(readiness.google.enabled).toBe(false);
	expect(readiness.meta.enabled).toBe(false);
	expect(readiness.meta.instagramConnectEnabled).toBe(false);
});

test("bad input is a 400", async () => {
	const { cookie } = await signUpUser();
	const error = await rpcClient(cookie)
		.dashboard({ range: "1y" as "7d" })
		.then(() => undefined)
		.catch((caught: { status?: number }) => caught);
	expect(error?.status).toBe(400);
});
