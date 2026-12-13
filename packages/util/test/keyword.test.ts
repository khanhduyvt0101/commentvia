import { expect, test } from "bun:test";
import { findMatchingRule, type KeywordRule } from "../lib/index.ts";

// Essential flow: a comment that contains an enabled rule's keyword picks that rule (the DM the creator promised).
const rule = (id: string, keyword: string, enabled = true): KeywordRule => ({
	id,
	postUrl: "https://www.instagram.com/p/demo/",
	keyword,
	dmLink: "https://shop.example.com/x",
	dmMessage: "link",
	publicReply: "sent",
	enabled,
	createdAt: "2026-01-01T00:00:00.000Z",
});
const event = (text: string) => ({
	commentId: "c",
	mediaId: "m",
	username: "u",
	text,
	receivedAt: "2026-01-01T00:00:00.000Z",
});

test("matches case-insensitively and after Unicode normalization", () => {
	expect(
		findMatchingRule([rule("a", "Outfit")], event("send OUTFIT pls"))?.rule.id,
	).toBe("a");
	expect(
		findMatchingRule([rule("w", "ｌｉｎｋ")], event("link please"))?.rule.id,
	).toBe("w");
});

test("skips disabled rules and returns the first enabled match", () => {
	const rules = [
		rule("off", "link", false),
		rule("on", "link"),
		rule("later", "link"),
	];
	expect(findMatchingRule(rules, event("link"))?.rule.id).toBe("on");
	expect(findMatchingRule(rules, event("nothing here"))).toBeUndefined();
});
