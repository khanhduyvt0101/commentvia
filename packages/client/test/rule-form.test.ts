import { describe, expect, test } from "bun:test";
import type { Rule } from "@commentvia/api-client";
import { createCommentViaRpcClient } from "@commentvia/api-client/orpc";
import { matchComment } from "@commentvia/util";
import {
	addKeywords,
	captionLine,
	emptyRuleForm,
	keywordOptionState,
	linkError,
	ruleInput,
	saveRule,
	sampleComments,
	validateRuleForm,
	variantRoom,
	withKeywords,
} from "../app/lib/rule-form";

const hint = "Sent! If you don't follow me yet, check your message Requests 💌";

const validForm = () => ({
	...withKeywords(emptyRuleForm(hint), ["guide"]),
	mediaId: "m1",
	postUrl: "https://www.instagram.com/p/abc/",
	dmMessage: "Here is the guide",
	dmLink: "https://example.com/guide",
});

// Essential flow: the editor never sends a rule the API would refuse, and shows the right inline message instead.
describe("validateRuleForm", () => {
	test("a complete form has no errors", () => {
		expect(validateRuleForm(validForm(), 3)).toEqual({});
	});

	test("empty form names every missing field", () => {
		expect(validateRuleForm(emptyRuleForm(hint), 3)).toEqual({
			where: "whereRequired",
			keywords: "keywordsRequired",
			dmMessage: "dmRequired",
			dmLink: "linkRequired",
		});
	});

	test("next post counts as a place", () => {
		const form = { ...validForm(), mediaId: null, nextPost: true };
		expect(validateRuleForm(form, 10).where).toBeUndefined();
	});

	test("DM over 1,000 characters", () => {
		const form = { ...validForm(), dmMessage: "a".repeat(1001) };
		expect(validateRuleForm(form, 3).dmMessage).toBe("dmTooLong");
	});

	test("more variants than the plan allows", () => {
		const form = { ...validForm(), replyVariants: ["a", "b", "c", "d"] };
		expect(validateRuleForm(form, 3).replyVariants).toBe("variantLimit");
		expect(validateRuleForm(form, 10).replyVariants).toBeUndefined();
	});
});

test("link validation wants https", () => {
	expect(linkError("")).toBe("linkRequired");
	expect(linkError("http://example.com")).toBe("linkHttps");
	expect(linkError("example.com")).toBe("linkHttps");
	expect(linkError("https://localhost")).toBe("linkInvalid");
	expect(linkError("https://shop.example.com/a?b=1")).toBeNull();
});

test("variant room: Free stops at 3 with a Pro hint, Pro at 10", () => {
	expect(variantRoom(2, 3)).toBe("ok");
	expect(variantRoom(3, 3)).toBe("pro");
	expect(variantRoom(9, 10)).toBe("ok");
	expect(variantRoom(10, 10)).toBe("full");
});

test("keyword chips split on commas, trim and dedupe", () => {
	expect(addKeywords(["Link"], " link, guide ,, recipe")).toEqual([
		"Link",
		"guide",
		"recipe",
	]);
});

describe("keyword option defaults", () => {
	test("Latin 5+ letters: accents ignored, typos allowed", () => {
		expect(keywordOptionState(["guide"])).toMatchObject({
			ignoreAccents: true,
			allowTypos: true,
			typoDisabled: false,
		});
	});
	test("keyword with its own accents keeps accents", () => {
		expect(keywordOptionState(["giá"]).ignoreAccents).toBe(false);
	});
	test("CJK/Thai: typos disabled", () => {
		const state = keywordOptionState(["链接"]);
		expect(state.typoDisabled).toBe(true);
		expect(withKeywords(emptyRuleForm(hint), ["链接"]).allowTypos).toBe(false);
	});
	test("hand-set options are kept when keywords change", () => {
		const form = {
			...emptyRuleForm(hint),
			allowTypos: false,
			optionsTouched: true,
		};
		expect(withKeywords(form, ["guide"]).allowTypos).toBe(false);
	});
});

test("save payload drops empty variants and the post when armed for the next post", () => {
	const form = {
		...validForm(),
		nextPost: true,
		replyVariants: [hint, "  ", "Check your DMs"],
	};
	const input = ruleInput(form);
	expect(input.mediaId).toBeNull();
	expect(input.postUrl).toBeUndefined();
	expect(input.replyVariants).toEqual([hint, "Check your DMs"]);
	expect(input.matchOptions).toEqual({ ignoreAccents: true, allowTypos: true });
});

test("tester samples: exact, forgiving and no match", () => {
	const templates = {
		exact: "{{keyword}} please!",
		variant: "I want the {{keyword}} 🙏",
		none: "So pretty",
	};
	const samples = sampleComments("guide", templates);
	const kinds = samples.map(
		(comment) => matchComment(comment, { keywords: ["guide"] })?.kind ?? "none",
	);
	expect(kinds).toEqual(["exact", "typo", "none"]);
	expect(sampleComments("", templates)).toEqual([]);
});

test("caption line puts the keyword in", () => {
	expect(
		captionLine("guide", "Comment {{keyword}} and I'll DM you the link"),
	).toBe("Comment GUIDE and I'll DM you the link");
	expect(captionLine("链接", "评论「{{keyword}}」")).toBe("评论「链接」");
});

// Data loss: a Free user at the live-rule limit keeps the rule they just wrote (saved paused, not dropped).
describe("saveRule", () => {
	const saved = { id: "r1" } as Rule;
	test("creates live", async () => {
		const calls: unknown[] = [];
		const client = {
			create: async (input: unknown) => (calls.push(input), saved),
			update: async () => saved,
		};
		const result = await saveRule(client, undefined, validForm());
		expect(result).toEqual({ rule: saved, paused: false, created: true });
		expect(calls).toMatchObject([{ live: true }]);
	});

	test("over the live limit (typed rule_limit over the wire): saved paused", async () => {
		const lives: boolean[] = [];
		const client = createCommentViaRpcClient({
			apiBaseUrl: "https://api.example.com",
			fetch: (async (request: Request) => {
				const body = (await request.json()) as { json: { live: boolean } };
				lives.push(body.json.live);
				if (body.json.live) {
					return Response.json(
						{
							json: {
								defined: true,
								code: "rule_limit",
								status: 403,
								message: "Your plan's live rule limit is reached.",
								data: { limit: 3, live: 3 },
							},
						},
						{ status: 403 },
					);
				}
				return Response.json({ json: { ...saved, live: false } });
			}) as typeof fetch,
		});
		const result = await saveRule(client.rule, undefined, validForm());
		expect(result.paused).toBe(true);
		expect(result.rule.id).toBe("r1");
		expect(lives).toEqual([true, false]);
	});

	test("other errors are not swallowed; edits use update", async () => {
		const failing = {
			create: async () => {
				throw new Error("network");
			},
			update: async (input: { id: string }) => ({ id: input.id }) as Rule,
		};
		await expect(saveRule(failing, undefined, validForm())).rejects.toThrow(
			"network",
		);
		const edited = await saveRule(failing, "r9", validForm());
		expect(edited).toEqual({
			rule: { id: "r9" } as Rule,
			paused: false,
			created: false,
		});
	});
});
