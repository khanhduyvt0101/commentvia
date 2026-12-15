import { expect, test } from "bun:test";
import {
	languageFromHeader,
	MESSAGE_LANGUAGES,
	MESSAGE_TEXTS,
	ruleMessageLanguage,
	toMessageLanguage,
} from "../src/message-texts";
import {
	BRANDING_LINE,
	composeDm,
	DEFAULT_PUBLIC_REPLY,
	followPromptMessage,
	pickPublicReply,
	tapFirstMessage,
} from "../src/messages";

// The fixed texts CommentVia adds to a creator's DMs follow the creator's app language, English when unknown; the
// creator's own text is never translated.

test("language pick: Accept-Language by weight, primary subtag, unknown = undefined", () => {
	expect(languageFromHeader("vi")).toBe("vi");
	expect(languageFromHeader("pt-BR,en;q=0.8")).toBe("pt");
	expect(languageFromHeader("xx-YY, de;q=0.5, fr;q=0.7")).toBe("fr");
	expect(languageFromHeader("en;q=0, ja")).toBe("ja");
	expect(languageFromHeader("zh_Hans")).toBe("zh");
	expect(languageFromHeader("tr, ko")).toBeUndefined();
	expect(languageFromHeader("")).toBeUndefined();
	expect(languageFromHeader(null)).toBeUndefined();
	expect(toMessageLanguage("AR")).toBe("ar");
});

test("rule language: saved dmLanguage, else English", () => {
	expect(ruleMessageLanguage({ matchOptions: { dmLanguage: "de" } })).toBe(
		"de",
	);
	expect(ruleMessageLanguage({ matchOptions: { dmLanguage: "tr" } })).toBe(
		"en",
	);
	expect(ruleMessageLanguage({ matchOptions: { dmLanguage: 3 } })).toBe("en");
	expect(ruleMessageLanguage({ matchOptions: {} })).toBe("en");
	expect(ruleMessageLanguage({ matchOptions: null })).toBe("en");
});

test("every language has every text; brand, URL and emoji stay exact; buttons fit Instagram's 20 chars", () => {
	for (const language of MESSAGE_LANGUAGES) {
		const texts = MESSAGE_TEXTS[language];
		for (const value of Object.values(texts)) {
			expect(value.trim().length).toBeGreaterThan(0);
		}
		expect(texts.branding).toContain("CommentVia");
		expect(texts.branding).toEndWith("· https://commentvia.com/?ref=dm");
		expect(texts.publicReply).toContain("💌");
		expect(texts.tapFirst).toContain("👇");
		expect(texts.followPrompt).toContain("@{username}");
		expect(texts.followPrompt).toContain("{button}");
		expect([...texts.tapButton].length).toBeLessThanOrEqual(20);
		expect([...texts.tapAgain].length).toBeLessThanOrEqual(20);
	}
	expect(DEFAULT_PUBLIC_REPLY).toBe(MESSAGE_TEXTS.en.publicReply);
	expect(BRANDING_LINE).toBe(MESSAGE_TEXTS.en.branding);
});

test("messages use the creator's language for fixed texts only, English by default", () => {
	const rule = {
		dmMessage: "Hier ist mein Link: https://shop.example.com/x",
		dmLink: "https://shop.example.com/x",
	};
	const dm = composeDm(rule, {
		trackedLink: "https://api.example.com/l/abc",
		branding: true,
		language: "vi",
	});
	expect(dm).toBe(
		`Hier ist mein Link: https://api.example.com/l/abc\n\n${MESSAGE_TEXTS.vi.branding}`,
	);
	expect(composeDm(rule, { trackedLink: null, branding: true })).toEndWith(
		BRANDING_LINE,
	);

	const tap = tapFirstMessage(rule, "evt_1", "ja");
	expect(tap.text).toBe(`Hier ist mein Link:\n\n${MESSAGE_TEXTS.ja.tapFirst}`);
	expect(tap.quickReplies).toEqual([
		{ title: MESSAGE_TEXTS.ja.tapButton, payload: "cv_link:evt_1" },
	]);
	expect(tapFirstMessage(rule, "evt_1").quickReplies?.[0]?.title).toBe(
		"Send me the link",
	);

	const follow = followPromptMessage("maya.shop", "evt_2", "es");
	expect(follow.text).toBe(
		"Sigue primero a @maya.shop, luego toca «Tocar de nuevo» y te envío el enlace.",
	);
	expect(follow.quickReplies?.[0]?.title).toBe("Tocar de nuevo");
	expect(followPromptMessage("maya.shop", "evt_2").text).toBe(
		`Follow @maya.shop first, then tap "Tap again" and I'll send you the link.`,
	);

	const noVariants = { replyVariants: null, publicReply: "" };
	expect(pickPublicReply(noVariants, 0, 3, "fr")).toBe(
		MESSAGE_TEXTS.fr.publicReply,
	);
	expect(pickPublicReply(noVariants, 0, 3)).toBe(DEFAULT_PUBLIC_REPLY);
	// The creator's own reply is never translated.
	expect(
		pickPublicReply(
			{ replyVariants: ["Gửi rồi nha"], publicReply: "" },
			0,
			3,
			"de",
		),
	).toBe("Gửi rồi nha");
});
