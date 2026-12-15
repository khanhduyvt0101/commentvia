import { afterEach, beforeEach, expect, test } from "bun:test";
import {
	getDefaultApiBaseUrl,
	getDefaultWebsiteBaseUrl,
} from "@commentvia/util";
import { eq } from "drizzle-orm";
import { handleRequest } from "../src/app";
import { db } from "../src/db/client";
import { countSentDm } from "../src/engine";
import { igAccounts } from "../src/db/schema";
import { type GraphReader, setGraphReader } from "../src/graph-client";
import { InstagramApiError } from "../src/instagram";
import {
	addEvent,
	connectAccount,
	FREE,
	outcome,
	PRO_TRIAL,
	TEST_TOKEN,
	testTokenKey,
	validRule,
} from "./support/app-fixtures";
import { rpcClient, signUpUser } from "./support/users";

// Essential flow: the post picker and the missed-comment scan read Instagram with the user's decrypted token through
// an injectable Graph client (fake here, no live HTTP), count without sending, and map failures to typed errors.
// account.get / plan.get show the user's entitlements; pricing.foundingSeats is public for the website.

const DAY_MS = 86_400_000;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

beforeEach(() => {
	process.env.COMMENTVIA_TOKEN_KEY = testTokenKey.toString("base64");
});
afterEach(() => {
	delete process.env.COMMENTVIA_TOKEN_KEY;
	setGraphReader();
});

const fakeGraph = (
	comments: Record<
		string,
		{ id: string; text: string; at: string; from: string }[]
	>,
	failWith?: InstagramApiError,
) => {
	const tokens: string[] = [];
	const client: GraphReader = {
		async listMedia({ token }) {
			tokens.push(token);
			if (failWith) throw failWith;
			return [
				{
					id: "m1",
					caption: `Spring outfit ${"x".repeat(100)}`,
					media_type: "IMAGE",
					media_url: "https://cdn.example.com/m1.jpg",
					permalink: "https://www.instagram.com/p/m1/",
					timestamp: ago(DAY_MS),
				},
				{
					id: "m2",
					media_type: "VIDEO",
					media_url: "https://cdn.example.com/m2.mp4",
					thumbnail_url: "https://cdn.example.com/m2.jpg",
					timestamp: ago(3 * DAY_MS),
				},
			];
		},
		async listComments({ token, mediaId }) {
			tokens.push(token);
			return (comments[mediaId] ?? []).map((c) => ({
				id: c.id,
				text: c.text,
				timestamp: c.at,
				from: { id: c.from, username: c.from },
			}));
		},
		async mediaTimestamp() {
			return null;
		},
	};
	setGraphReader(client);
	return tokens;
};

test("media.recent: the account's posts with the decrypted token; errors are typed", async () => {
	expect(await outcome(rpcClient().media.recent())).toBe("UNAUTHORIZED");
	const user = await signUpUser();
	const client = rpcClient(user.cookie);
	expect(await outcome(client.media.recent())).toBe("not_connected");

	const account = await connectAccount(user.id, PRO_TRIAL);
	const tokens = fakeGraph({});
	const recent = await client.media.recent();
	expect(tokens).toEqual([TEST_TOKEN]);
	expect(recent.igAccountId).toBe(account.id);
	expect(recent.items.map((m) => m.id)).toEqual(["m1", "m2"]);
	expect(recent.items[0]?.caption).toHaveLength(80);
	expect(recent.items[1]?.thumbnailUrl).toBe("https://cdn.example.com/m2.jpg");
	expect(JSON.stringify(recent)).not.toContain(TEST_TOKEN);

	// Another user's account id is not usable.
	const other = await signUpUser();
	const otherAccount = await connectAccount(other.id, PRO_TRIAL);
	expect(
		await outcome(client.media.recent({ igAccountId: otherAccount.id })),
	).toBe("not_connected");

	fakeGraph({}, new InstagramApiError("media", 500, false));
	expect(await outcome(client.media.recent())).toBe("instagram_error");
	fakeGraph({}, new InstagramApiError("media", 400, true));
	expect(await outcome(client.media.recent())).toBe("connection_expired");
	const [row] = await db
		.select({ status: igAccounts.status })
		.from(igAccounts)
		.where(eq(igAccounts.id, account.id));
	expect(row?.status).toBe("needs_reconnect");
});

test("scan.run counts matching comments of the last 7 days without sending", async () => {
	const user = await signUpUser();
	const account = await connectAccount(user.id, PRO_TRIAL);
	const client = rpcClient(user.cookie);
	// An already-answered comment is not "missed".
	const rule = await client.rule.create({ ...validRule, live: false });
	const answeredEvent = await addEvent(rule.id, account.id);
	fakeGraph({
		m1: [
			{ id: "c1", text: "LINK please", at: ago(60_000), from: "fan1" },
			{ id: "c2", text: "links!", at: ago(6.5 * DAY_MS), from: "fan2" },
			{ id: "c3", text: "nice photo", at: ago(DAY_MS), from: "fan3" },
			{ id: "c4", text: "link", at: ago(8 * DAY_MS), from: "fan4" },
			{ id: "c5", text: "link", at: ago(DAY_MS), from: account.igUserId },
			{ id: `c_${answeredEvent}`, text: "link", at: ago(DAY_MS), from: "fan6" },
		],
		m2: [{ id: "c7", text: "lnk link", at: ago(2 * DAY_MS), from: "fan1" }],
	});
	const result = await client.scan.run({ keywords: ["link"] });
	expect(result.found).toBe(3);
	expect(result.people).toBe(2);
	expect(result.expiringToday).toBe(1);
	expect(result.perDay).toHaveLength(7);
	expect(result.perDay[0]).toBe(1);
	expect(result.perDay[6]).toBe(1);
	expect(result.perMedia.map((m) => [m.id, m.found])).toEqual([
		["m1", 2],
		["m2", 1],
	]);
	expect(result.scannedMedia).toBe(2);

	const only = await client.scan.run({ keywords: ["link"], mediaIds: ["m2"] });
	expect(only.found).toBe(1);
	expect(await outcome(rpcClient().scan.run({ keywords: ["link"] }))).toBe(
		"UNAUTHORIZED",
	);
});

test("account.get and plan.get: own profile, accounts without tokens, entitlements, usage", async () => {
	const user = await signUpUser();
	const client = rpcClient(user.cookie);
	const before = await client.account.get();
	expect(before.user.id).toBe(user.id);
	expect(before.accounts).toEqual([]);
	expect(before.entitlements.tier).toBe("free");
	expect(before.usage.dmsLimit).toBe(1000);

	const account = await connectAccount(user.id, PRO_TRIAL);
	const rule = await client.rule.create({ ...validRule, live: false });
	await addEvent(rule.id, account.id, { status: "sent", sentAt: new Date() });
	await countSentDm(db, account.id, new Date());
	const after = await client.account.get();
	expect(after.entitlements).toMatchObject({ tier: "pro", reason: "trial" });
	expect(after.entitlements.trialDaysLeft).toBe(13);
	expect(after.accounts.map((a) => a.id)).toEqual([account.id]);
	expect(JSON.stringify(after)).not.toContain("access");
	expect(after.usage.dmsSent).toBe(1);
	expect(after.usage.dmsLimit).toBeNull();

	const free = await signUpUser();
	await connectAccount(free.id, FREE);
	const plan = await rpcClient(free.cookie).plan.get();
	expect(plan.entitlements.tier).toBe("free");
	expect(plan.plans.map((p) => p.id)).toContain("pro_founding_yearly");
	expect(plan.foundingSeats).toEqual({ seatsLeft: 200, total: 200 });
	expect(await outcome(rpcClient().account.get())).toBe("UNAUTHORIZED");
	expect(await outcome(rpcClient().plan.get())).toBe("UNAUTHORIZED");
});

test("pricing.foundingSeats is public with CORS for the website origin only", async () => {
	expect(await rpcClient().pricing.foundingSeats()).toEqual({
		seatsLeft: 200,
		total: 200,
	});
	const api = getDefaultApiBaseUrl();
	const website = getDefaultWebsiteBaseUrl();
	const call = (path: string, method = "POST") =>
		handleRequest(
			new Request(`${api}/rpc/${path}`, {
				method,
				headers: { origin: website, "content-type": "application/json" },
				body: method === "POST" ? "{}" : undefined,
			}),
		);
	const preflight = await call("pricing/foundingSeats", "OPTIONS");
	expect(preflight.headers.get("access-control-allow-origin")).toBe(website);
	const seats = await call("pricing/foundingSeats");
	expect(seats.status).toBe(200);
	expect(seats.headers.get("access-control-allow-origin")).toBe(website);
	const other = await call("account/get");
	expect(other.headers.get("access-control-allow-origin")).toBeNull();
});
