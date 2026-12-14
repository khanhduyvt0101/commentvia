import { expect, test } from "bun:test";
import {
	decodeKeywordShare,
	encodeKeywordShare,
	KEYWORD_SHARE_MAX_CHARS,
} from "../lib/keyword-share.ts";

// Keyword Checker share links: state survives the round trip; a bad hash never crashes the page.
const state = {
	keywords: ["link", "giá", "链接"],
	comments: ["send LINK 🔥", "cho mình xin giá", "我想要链接"],
	ignoreAccents: true,
	allowTypos: false,
};

test("round trip, with or without #", () => {
	const { hash, truncated } = encodeKeywordShare(state);
	expect(truncated).toBe(false);
	expect(hash).toMatch(/^[A-Za-z0-9_-]+$/);
	expect(decodeKeywordShare(hash)).toEqual(state);
	expect(decodeKeywordShare(`#${hash}`)).toEqual(state);
});

test("long input is cut to the size cap and still decodes", () => {
	const comments = Array.from(
		{ length: 200 },
		(_, i) => `comment ${i} ${"ý".repeat(40)}`,
	);
	const { hash, truncated } = encodeKeywordShare({ ...state, comments });
	expect(truncated).toBe(true);
	expect(hash.length).toBeLessThanOrEqual(KEYWORD_SHARE_MAX_CHARS);
	const decoded = decodeKeywordShare(hash);
	expect(decoded?.keywords).toEqual(state.keywords);
	const kept = decoded?.comments ?? [];
	expect(kept.length).toBeGreaterThan(0);
	expect(kept).toEqual(comments.slice(0, kept.length));
});

test("garbage, oversized and unknown versions decode to null", () => {
	const wrongVersion = btoa(
		JSON.stringify({ v: 2, k: [], c: [], a: true, t: true }),
	).replace(/=+$/, "");
	for (const bad of [
		"",
		"#",
		null,
		undefined,
		"%%%",
		"not base64!",
		"aGVsbG8",
		btoa("[1,2,3]"),
		wrongVersion,
		"A".repeat(KEYWORD_SHARE_MAX_CHARS + 1),
		"_-_-_-",
		"_w",
	]) {
		expect(decodeKeywordShare(bad)).toBeNull();
	}
});
