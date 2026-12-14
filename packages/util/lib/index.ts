import { z } from "zod";
import { type CommentMatch, type MatchOptions, matchComment } from "./match.ts";

export * from "./urls.ts";

export const keywordRuleSchema = z.object({
	id: z.string(),
	postUrl: z.string().url(),
	keyword: z.string().min(1),
	dmLink: z.string().url(),
	dmMessage: z.string().min(1),
	publicReply: z.string().min(1),
	enabled: z.boolean(),
	createdAt: z.string(),
});

export type KeywordRule = z.infer<typeof keywordRuleSchema>;

export const instagramCommentEventSchema = z.object({
	commentId: z.string(),
	mediaId: z.string(),
	postUrl: z.string().url().optional(),
	username: z.string(),
	text: z.string(),
	receivedAt: z.string(),
});

export type InstagramCommentEvent = z.infer<typeof instagramCommentEventSchema>;

export type AutomationMatch = {
	rule: KeywordRule;
	event: InstagramCommentEvent;
	normalizedKeyword: string;
	/** How and where the comment matched (offsets into `event.text`). */
	match: CommentMatch;
};

export const normalizeKeyword = (value: string) =>
	value.trim().toLocaleLowerCase().normalize("NFKC");

/** Rule fields the engine adds over time (`keywords`, `matchOptions`); read when present. */
type RuleMatchFields = {
	keywords?: readonly string[] | null;
	matchOptions?: Omit<MatchOptions, "keywords"> | null;
};

/** First enabled rule (in order) whose keywords match the comment (`matchComment`, design-spec §6.3). */
export const findMatchingRule = (
	rules: KeywordRule[],
	event: InstagramCommentEvent,
): AutomationMatch | undefined => {
	for (const rule of rules) {
		if (!rule.enabled) {
			continue;
		}

		const extra = rule as KeywordRule & RuleMatchFields;
		const keywords = extra.keywords?.length ? extra.keywords : [rule.keyword];
		const match = matchComment(event.text, {
			...extra.matchOptions,
			keywords,
		});
		if (match) {
			return {
				event,
				match,
				normalizedKeyword: normalizeKeyword(match.keyword),
				rule,
			};
		}
	}

	return undefined;
};

export * from "./entitlements.ts";
export * from "./keyword-share.ts";
export * from "./match.ts";
export * from "./pacing.ts";
export * from "./plans.ts";
export { countBucket } from "./events.ts";
export * as designTokens from "./design-tokens.ts";
