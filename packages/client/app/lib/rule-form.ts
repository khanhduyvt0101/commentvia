/**
 * Pure logic of the rule editor (design-spec §5.5): form state, defaults from the keywords, validation to i18n error
 * keys, the save payload, reply-variant limits, tester samples and the caption line. No React, no network: unit
 * tested in `test/rule-form.test.ts`.
 */
import {
	appErrorOf,
	type Rule,
	type RuleCreateInput,
	type RuleUpdateInput,
} from "@commentvia/api-client";
import { keywordCapabilities } from "@commentvia/util";

export const DM_MAX = 1000;
export const KEYWORD_MAX = 40;
export const KEYWORDS_MAX = 20;
export const VARIANT_MAX = 300;

export interface RuleForm {
	mediaId: string | null;
	postUrl: string | null;
	nextPost: boolean;
	keywords: string[];
	ignoreAccents: boolean;
	allowTypos: boolean;
	/** The user changed an option by hand: stop following the keyword defaults. */
	optionsTouched: boolean;
	dmMessage: string;
	dmLink: string;
	namePost: boolean;
	inboxAssist: boolean;
	followersOnly: boolean;
	replyVariants: string[];
}

export type RuleField =
	| "where"
	| "keywords"
	| "dmMessage"
	| "dmLink"
	| "replyVariants";

/** Field -> i18n key under `editor.errors`. */
export type RuleErrors = Partial<Record<RuleField, string>>;

export const emptyRuleForm = (requestsHint: string): RuleForm => ({
	mediaId: null,
	postUrl: null,
	nextPost: false,
	keywords: [],
	ignoreAccents: true,
	allowTypos: true,
	optionsTouched: false,
	dmMessage: "",
	dmLink: "",
	namePost: false,
	inboxAssist: false,
	followersOnly: false,
	replyVariants: [requestsHint],
});

export const formFromRule = (rule: Rule): RuleForm => ({
	mediaId: rule.mediaId,
	postUrl: rule.mediaId ? rule.postUrl : null,
	nextPost: rule.nextPost,
	keywords: rule.keywords,
	ignoreAccents: rule.matchOptions.ignoreAccents,
	allowTypos: rule.matchOptions.allowTypos,
	optionsTouched: true,
	dmMessage: rule.dmMessage,
	dmLink: rule.dmLink,
	namePost: rule.namePost,
	inboxAssist: rule.inboxAssist,
	followersOnly: rule.followersOnly,
	replyVariants: rule.replyVariants,
});

/** Splits typed text on commas/new lines into new keyword chips (trimmed, deduped case-insensitively, max length). */
export const addKeywords = (current: string[], typed: string): string[] => {
	const next = [...current];
	const seen = new Set(current.map((value) => value.toLocaleLowerCase()));
	for (const part of typed.split(/[,，、\n]/)) {
		const value = part.trim().slice(0, KEYWORD_MAX);
		const key = value.toLocaleLowerCase();
		if (!value || seen.has(key) || next.length >= KEYWORDS_MAX) continue;
		seen.add(key);
		next.push(value);
	}
	return next;
};

export interface KeywordOptionState {
	/** Defaults the toggles follow until the user changes them. */
	ignoreAccents: boolean;
	allowTypos: boolean;
	/** Every keyword is CJK/Thai (no word boundaries): typo tolerance never applies. */
	typoDisabled: boolean;
	/** Some keyword is too short (< 5 Latin letters) or non-Latin for typo tolerance. */
	typoPartial: boolean;
	/** Some keyword has its own accents: accent folding is off for it (protects tone-marked words). */
	accentPartial: boolean;
}

/** Spec §5.5 defaults: "Ignore accents" on when no keyword has diacritics; "Allow small typos" on for Latin 5+. */
export const keywordOptionState = (keywords: string[]): KeywordOptionState => {
	if (keywords.length === 0) {
		return {
			ignoreAccents: true,
			allowTypos: true,
			typoDisabled: false,
			typoPartial: false,
			accentPartial: false,
		};
	}
	const caps = keywords.map((keyword) => keywordCapabilities(keyword));
	const anyTypo = caps.some((cap) => cap.typoTolerant);
	return {
		ignoreAccents: caps.every((cap) => cap.accentFoldable || cap.substring),
		allowTypos: anyTypo,
		typoDisabled: caps.every((cap) => cap.substring),
		typoPartial: anyTypo && caps.some((cap) => !cap.typoTolerant),
		accentPartial: caps.some((cap) => !cap.accentFoldable && !cap.substring),
	};
};

/** Applies the keyword defaults unless the user already set the options by hand. */
export const withKeywords = (form: RuleForm, keywords: string[]): RuleForm => {
	if (form.optionsTouched) return { ...form, keywords };
	const state = keywordOptionState(keywords);
	return {
		...form,
		keywords,
		ignoreAccents: state.ignoreAccents,
		allowTypos: state.allowTypos && !state.typoDisabled,
	};
};

/** `https://` link check; returns an error key or null. */
export const linkError = (value: string): string | null => {
	const link = value.trim();
	if (!link) return "linkRequired";
	if (!/^https:\/\//i.test(link)) return "linkHttps";
	try {
		const url = new URL(link);
		if (!url.hostname.includes(".")) return "linkInvalid";
	} catch {
		return "linkInvalid";
	}
	return null;
};

export const variantLimit = (planLimit: number) =>
	Math.max(1, Math.min(planLimit, 10));

/** Can one more public reply variant be added? `pro` = the next one is past the plan's limit. */
export const variantRoom = (
	count: number,
	planLimit: number,
): "ok" | "pro" | "full" => {
	if (count < variantLimit(planLimit)) return "ok";
	return planLimit < 10 ? "pro" : "full";
};

export const validateRuleForm = (
	form: RuleForm,
	planVariantLimit: number,
): RuleErrors => {
	const errors: RuleErrors = {};
	if (!form.mediaId && !form.nextPost) errors.where = "whereRequired";
	if (form.keywords.length === 0) errors.keywords = "keywordsRequired";
	const dm = form.dmMessage.trim();
	if (!dm) errors.dmMessage = "dmRequired";
	else if (dm.length > DM_MAX) errors.dmMessage = "dmTooLong";
	const link = linkError(form.dmLink);
	if (link) errors.dmLink = link;
	const variants = cleanVariants(form.replyVariants);
	if (variants.some((value) => value.length > VARIANT_MAX)) {
		errors.replyVariants = "variantTooLong";
	} else if (variants.length > variantLimit(planVariantLimit)) {
		errors.replyVariants = "variantLimit";
	}
	return errors;
};

export const cleanVariants = (variants: string[]) =>
	variants.map((value) => value.trim()).filter(Boolean);

/** The `rule.create` / `rule.update` fields from the form (empty reply variants dropped). */
export const ruleInput = (
	form: RuleForm,
): Omit<RuleCreateInput, "live" | "name"> => ({
	mediaId: form.nextPost ? null : form.mediaId,
	...(form.postUrl && !form.nextPost ? { postUrl: form.postUrl } : {}),
	nextPost: form.nextPost,
	keywords: form.keywords,
	matchOptions: {
		ignoreAccents: form.ignoreAccents,
		allowTypos: form.allowTypos,
	},
	dmMessage: form.dmMessage.trim(),
	dmLink: form.dmLink.trim(),
	namePost: form.namePost,
	inboxAssist: form.inboxAssist,
	followersOnly: form.followersOnly,
	replyVariants: cleanVariants(form.replyVariants),
});

/** Swaps two neighbouring letters in the middle: a realistic one-typo sample ("link" stays too short to typo). */
export const typoOf = (keyword: string): string => {
	const chars = Array.from(keyword);
	if (chars.length < 5) return keyword;
	const at = Math.floor(chars.length / 2) - 1;
	const a = chars[at] as string;
	chars[at] = chars[at + 1] as string;
	chars[at + 1] = a;
	return chars.join("");
};

/**
 * Three sample comments for the tester from localized templates (`{{keyword}}` placeholders): one exact, one that
 * shows the forgiving matcher (typo when allowed, else upper case), one without the keyword.
 */
export const sampleComments = (
	keyword: string,
	templates: { exact: string; variant: string; none: string },
): string[] => {
	if (!keyword) return [];
	const caps = keywordCapabilities(keyword);
	const shown = caps.typoTolerant
		? typoOf(keyword.toLocaleLowerCase())
		: keyword.toLocaleUpperCase();
	return [
		templates.exact.replaceAll("{{keyword}}", keyword),
		templates.variant.replaceAll("{{keyword}}", shown),
		templates.none,
	];
};

/** Copy-ready caption line from a localized template (`{{keyword}}`), keyword in upper case for Latin scripts. */
export const captionLine = (keyword: string, template: string): string => {
	const shown = /\p{Script=Latin}/u.test(keyword)
		? keyword.toLocaleUpperCase()
		: keyword;
	return template.replaceAll("{{keyword}}", shown);
};

/** Host of a link for the DM link card ("" when it is not a valid URL yet). */
export const linkHost = (value: string): string => {
	try {
		return new URL(value.trim()).hostname.replace(/^www\./, "");
	} catch {
		return "";
	}
};

export interface RuleSaver {
	create: (input: RuleCreateInput) => Promise<Rule>;
	update: (input: RuleUpdateInput) => Promise<Rule>;
}

/**
 * Saves the editor's rule. A new rule goes live at once; when the Free plan's live rules are all in use
 * (`rule_limit`) it is saved paused instead, so the user's work is never lost (pricing.md §3 moment 3).
 */
export const saveRule = async (
	client: RuleSaver,
	id: string | undefined,
	form: RuleForm,
): Promise<{ rule: Rule; paused: boolean; created: boolean }> => {
	const input = ruleInput(form);
	if (id) {
		return {
			rule: await client.update({ id, ...input }),
			paused: false,
			created: false,
		};
	}
	try {
		return {
			rule: await client.create({ ...input, live: true }),
			paused: false,
			created: true,
		};
	} catch (error) {
		if (appErrorOf(error)?.code !== "rule_limit") throw error;
		return {
			rule: await client.create({ ...input, live: false }),
			paused: true,
			created: true,
		};
	}
};
