import { expect, test } from "bun:test";
import { appErrorOf } from "@commentvia/api-client/errors";
import type { RuleCreateInput } from "@commentvia/contract";
import { eq } from "drizzle-orm";
import { db } from "../src/db/client";
import { keywordRules, replyEvents } from "../src/db/schema";
import {
	addEvent,
	connectAccount,
	FREE,
	outcome,
	PRO_TRIAL,
	validRule,
} from "./support/app-fixtures";
import { rpcClient, signUpUser } from "./support/users";

// Essential flow: the app's rule editor. A user only ever reads/changes their own rules; Free plan limits are
// enforced server-side with typed errors the app turns into the upgrade card (rule_limit, pro_required).

test("rule.* needs a session", async () => {
	const client = rpcClient();
	expect(await outcome(client.rule.list())).toBe("UNAUTHORIZED");
	expect(await outcome(client.rule.create(validRule))).toBe("UNAUTHORIZED");
	expect(await outcome(client.rule.delete({ id: "x" }))).toBe("UNAUTHORIZED");
});

test("user A cannot read, update, toggle or delete user B's rule", async () => {
	const a = await signUpUser();
	const b = await signUpUser();
	const clientA = rpcClient(a.cookie);
	const clientB = rpcClient(b.cookie);
	const ruleB = await clientB.rule.create({ ...validRule, name: "B's rule" });

	expect((await clientA.rule.list()).rules).toEqual([]);
	expect(await outcome(clientA.rule.get({ id: ruleB.id }))).toBe("NOT_FOUND");
	expect(
		await outcome(clientA.rule.update({ id: ruleB.id, name: "hijack" })),
	).toBe("NOT_FOUND");
	expect(
		await outcome(clientA.rule.setLive({ id: ruleB.id, live: false })),
	).toBe("NOT_FOUND");
	expect(await outcome(clientA.rule.delete({ id: ruleB.id }))).toBe(
		"NOT_FOUND",
	);

	const still = await clientB.rule.get({ id: ruleB.id });
	expect(still.name).toBe("B's rule");
	expect(still.live).toBe(true);
	// The old `rules` procedure (deployed clients) sees the new rule in the old shape.
	expect((await clientB.rules()).map((r) => [r.id, r.keyword])).toEqual([
		[ruleB.id, "link"],
	]);
});

test("create, update, delete round trip (delete removes its trail rows)", async () => {
	const user = await signUpUser();
	const account = await connectAccount(user.id, PRO_TRIAL);
	const client = rpcClient(user.cookie);
	const created = await client.rule.create({
		...validRule,
		keywords: [" link ", "guide"],
		mediaId: "media_1",
		postUrl: "https://www.instagram.com/p/abc/",
		replyVariants: ["Sent!", "Check your DMs"],
	});
	expect(created.keywords).toEqual(["link", "guide"]);
	expect(created.igAccountId).toBe(account.id);
	expect(created.matchOptions).toEqual({
		ignoreAccents: true,
		allowTypos: true,
	});

	const updated = await client.rule.update({
		id: created.id,
		nextPost: true,
		matchOptions: { ignoreAccents: false, allowTypos: true },
	});
	expect(updated.nextPost).toBe(true);
	expect(updated.mediaId).toBeNull();
	expect(updated.keywords).toEqual(["link", "guide"]);
	expect(updated.matchOptions.ignoreAccents).toBe(false);

	await addEvent(created.id, account.id);
	const listed = await client.rule.list();
	expect(listed.rules[0]?.today).toEqual({ sent: 1, opened: 0 });

	await client.rule.delete({ id: created.id });
	expect((await client.rule.list()).rules).toEqual([]);
	expect(
		await db
			.select()
			.from(replyEvents)
			.where(eq(replyEvents.ruleId, created.id)),
	).toEqual([]);
});

test("validation: keywords 1-20 of 1-40 chars, DM <= 1000, https link, <= 10 variants", async () => {
	const { cookie } = await signUpUser();
	const client = rpcClient(cookie);
	const bad = [
		{ ...validRule, keywords: [] },
		{ ...validRule, keywords: Array.from({ length: 21 }, (_, i) => `k${i}`) },
		{ ...validRule, keywords: ["x".repeat(41)] },
		{ ...validRule, keywords: ["   "] },
		{ ...validRule, dmMessage: "x".repeat(1001) },
		{ ...validRule, dmLink: "http://shop.example.com" },
		{ ...validRule, dmLink: "not a url" },
		{ ...validRule, replyVariants: Array(11).fill("hi") },
	];
	for (const input of bad) {
		expect(await outcome(client.rule.create(input))).toBe("BAD_REQUEST");
	}
});

test("Free: 3 live rules, the 4th is rule_limit (create and setLive); a paused one can be saved", async () => {
	const user = await signUpUser();
	await connectAccount(user.id, FREE);
	const client = rpcClient(user.cookie);
	for (let i = 0; i < 3; i += 1) {
		await client.rule.create({ ...validRule, name: `r${i}` });
	}
	const error = await client.rule
		.create({ ...validRule, name: "r4" })
		.catch((caught) => caught);
	expect(error.code).toBe("rule_limit");
	expect(error.data).toEqual({ limit: 3, live: 3 });
	expect(appErrorOf(error)?.code).toBe("rule_limit");

	const paused = await client.rule.create({ ...validRule, live: false });
	expect(paused.live).toBe(false);
	expect(
		await outcome(client.rule.setLive({ id: paused.id, live: true })),
	).toBe("rule_limit");

	const list = await client.rule.list();
	expect(list.liveCount).toBe(3);
	expect(list.liveLimit).toBe(3);
	const first = list.rules.find((rule) => rule.live);
	if (!first) throw new Error("no live rule");
	await client.rule.setLive({ id: first.id, live: false });
	expect((await client.rule.setLive({ id: paused.id, live: true })).live).toBe(
		true,
	);
});

test("Free: Pro-only fields and too many reply variants are pro_required; Pro trial allows them", async () => {
	const free = await signUpUser();
	await connectAccount(free.id, FREE);
	const freeClient = rpcClient(free.cookie);
	const proOnly: [Partial<RuleCreateInput>, string][] = [
		[{ nextPost: true }, "next_post"],
		[{ inboxAssist: true }, "inbox_assist"],
		[{ followersOnly: true }, "followers_only"],
		[{ replyVariants: ["a", "b", "c", "d"] }, "reply_variants"],
	];
	for (const [field, feature] of proOnly) {
		const error = await freeClient.rule
			.create({ ...validRule, ...field })
			.catch((caught) => caught);
		expect(error.code).toBe("pro_required");
		expect(error.data.feature).toBe(feature);
	}
	const plain = await freeClient.rule.create({ ...validRule, live: false });
	expect(
		await outcome(freeClient.rule.update({ id: plain.id, inboxAssist: true })),
	).toBe("pro_required");
	// Turning a Pro field OFF is always allowed.
	expect(
		await outcome(freeClient.rule.update({ id: plain.id, inboxAssist: false })),
	).toBe("ok");

	const pro = await signUpUser();
	await connectAccount(pro.id, PRO_TRIAL);
	const proRule = await rpcClient(pro.cookie).rule.create({
		...validRule,
		nextPost: true,
		inboxAssist: true,
		followersOnly: true,
		replyVariants: Array.from({ length: 10 }, (_, i) => `v${i}`),
	});
	expect(proRule.replyVariants).toHaveLength(10);
	expect(proRule.inboxAssist).toBe(true);
});

test("the app's UI language (<html lang> -> Accept-Language) is saved for the rule's fixed DM texts", async () => {
	const user = await signUpUser();
	await connectAccount(user.id, PRO_TRIAL);
	const client = rpcClient(user.cookie);
	const savedLanguage = async (id: string) => {
		const [row] = await db
			.select({ matchOptions: keywordRules.matchOptions })
			.from(keywordRules)
			.where(eq(keywordRules.id, id));
		return row?.matchOptions?.dmLanguage;
	};
	const scope = globalThis as { document?: unknown };
	scope.document = { documentElement: { lang: "vi" } };
	let created: Awaited<ReturnType<typeof client.rule.create>>;
	try {
		created = await client.rule.create(validRule);
	} finally {
		delete scope.document;
	}
	expect(await savedLanguage(created.id)).toBe("vi");
	// The language is not part of the editor's match options.
	expect(created.matchOptions).toEqual({
		ignoreAccents: true,
		allowTypos: true,
	});

	// A save without a language (old client) keeps it, also when matchOptions are replaced.
	await client.rule.update({
		id: created.id,
		matchOptions: { ignoreAccents: false, allowTypos: true },
	});
	expect(await savedLanguage(created.id)).toBe("vi");
	// A save from the app in another language switches it; unsupported languages change nothing.
	scope.document = { documentElement: { lang: "de" } };
	try {
		await client.rule.update({ id: created.id, name: "Neu" });
	} finally {
		delete scope.document;
	}
	expect(await savedLanguage(created.id)).toBe("de");
	scope.document = { documentElement: { lang: "tr" } };
	try {
		await client.rule.update({ id: created.id, name: "Yeni" });
	} finally {
		delete scope.document;
	}
	expect(await savedLanguage(created.id)).toBe("de");
});
