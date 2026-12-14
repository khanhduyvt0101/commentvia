import { expect, test } from "bun:test";
import { findMatchingRule, type KeywordRule } from "../lib/index.ts";
import { type MatchOptions, matchComment } from "../lib/match.ts";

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

// Forgiving keywords (design-spec §6.3): the matcher decides who gets the creator's link.
const m = (
	comment: string,
	keywords: string[],
	options: Omit<MatchOptions, "keywords"> = {},
) => matchComment(comment, { keywords, ...options });
const marked = (comment: string, keywords: string[]) => {
	const hit = m(comment, keywords);
	return hit ? comment.slice(hit.start, hit.end) : null;
};

test("exact means whole word: blink is not link", () => {
	expect(m("blink twice", ["link"])).toBeNull();
	expect(m("linked", ["link"])).toBeNull();
	expect(m("pls LINK!!", ["link"])).toEqual({
		kind: "exact",
		keyword: "link",
		start: 4,
		end: 8,
	});
});

test("Latin plural s/es counts as exact; multi-word keywords match in order", () => {
	expect(m("love these outfits", ["outfit"])?.kind).toBe("exact");
	expect(m("all the dresses", ["dress"])?.kind).toBe("exact");
	expect(marked("send the free guide now", ["free guide"])).toBe("free guide");
	expect(m("guide free", ["free guide"])).toBeNull();
});

test("emoji and punctuation are separators, offsets point into the original", () => {
	const comment = "🔥🔥LINK🔥 pls!!!";
	expect(marked(comment, ["link"])).toBe("LINK");
	expect(marked("“guide”, please 🙏", ["guide"])).toBe("guide");
	expect(marked("😍 ｌｉｎｋ", ["link"])).toBe("ｌｉｎｋ");
	expect(marked("give 🔥 now", ["🔥"])).toBe("🔥");
	expect(m("!!!", ["link"])).toBeNull();
});

test("accent folding only for diacritic-free keywords (Vietnamese giá vs gia)", () => {
	// Keyword without diacritics + Ignore accents: accented comments match as "accent".
	expect(m("cho mình xin giá", ["gia"])).toMatchObject({ kind: "accent" });
	expect(marked("cho mình xin giá ạ", ["gia"])).toBe("giá");
	expect(m("cho mình xin giá", ["gia"], { ignoreAccents: false })).toBeNull();
	// Keyword with diacritics: only that exact word, never a different tone or the bare form.
	expect(m("giá bao nhiêu", ["giá"])?.kind).toBe("exact");
	expect(m("gia bao nhiêu", ["giá"])).toBeNull();
	expect(m("già rồi", ["giá"])).toBeNull();
	// đ folds to d; precomposed and decomposed input are the same word.
	expect(m("đặt hàng", ["dat"])?.kind).toBe("accent");
	expect(m("gia\u0301", ["giá"])?.kind).toBe("exact");
	expect(m("café", ["cafe"])?.kind).toBe("accent");
});

test("one typo only for Latin keywords of 5+ letters with the same first letter", () => {
	expect(m("outfti please", ["outfit"])).toMatchObject({ kind: "typo" });
	expect(m("ouftit", ["outfit"])?.kind).toBe("typo");
	expect(m("gude", ["guide"])?.kind).toBe("typo");
	expect(m("lnk", ["link"])).toBeNull();
	expect(m("ink", ["link"])).toBeNull();
	expect(m("louts", ["outfit"])).toBeNull();
	expect(m("boutfit", ["outfit"])).toBeNull();
	expect(m("otfti", ["outfit"])).toBeNull();
	expect(m("outfti", ["outfit"], { allowTypos: false })).toBeNull();
});

test("CJK and Thai match as substrings; Arabic never gets typo matching", () => {
	expect(marked("我想要链接谢谢", ["链接"])).toBe("链接");
	expect(marked("リンクください", ["リンク"])).toBe("リンク");
	expect(marked("ขอลิงก์หน่อยค่ะ", ["ลิงก์"])).toBe("ลิงก์");
	expect(m("ขอลิงหน่อย", ["ลิงก์"])).toBeNull();
	expect(m("أريد الرابط", ["الرابط"])?.kind).toBe("exact");
	expect(m("أريد الرابت", ["الرابط"])).toBeNull();
	expect(m("मुझे लिंक दो", ["लिंक"])?.kind).toBe("exact");
	expect(m("मुझे लिंका दो", ["लिंक"])).toBeNull();
});

test("first keyword in order wins, even when a later one appears earlier", () => {
	expect(m("price and link", ["link", "price"])?.keyword).toBe("link");
	expect(m("price and lnk", ["link", "price"])?.keyword).toBe("price");
	expect(m("hello", ["link", "price"])).toBeNull();
});

test("findMatchingRule uses the forgiving matcher and the rule's keywords", () => {
	expect(findMatchingRule([rule("a", "link")], event("blink"))).toBeUndefined();
	const hit = findMatchingRule([rule("a", "outfit")], event("OUTFTI pls"));
	expect(hit?.match.kind).toBe("typo");
	expect(hit?.normalizedKeyword).toBe("outfit");
	const multi = {
		...rule("m", "unused"),
		keywords: ["guide", "link"],
		matchOptions: { allowTypos: false },
	};
	expect(findMatchingRule([multi], event("link pls"))?.match.keyword).toBe(
		"link",
	);
	expect(findMatchingRule([multi], event("gude"))).toBeUndefined();
});
