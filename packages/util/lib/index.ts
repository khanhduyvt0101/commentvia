import { z } from "zod";
import { type CommentMatch, type MatchOptions, matchComment } from "./match.ts";

export type ImportMetaWithEnv = ImportMeta & {
	env?: Record<string, string | undefined>;
};

export const localApiBaseUrl = "http://localhost:41412";
export const localAppBaseUrl = "http://localhost:41411";
export const localWebsiteBaseUrl = "http://localhost:41410";
export const productionApiBaseUrl = "https://api.commentvia.com";
export const productionAppBaseUrl = "https://app.commentvia.com";
export const productionWebsiteBaseUrl = "https://commentvia.com";

const viteEnv = () => (import.meta as ImportMetaWithEnv).env;

const parseBooleanEnv = (value: string | boolean | undefined) => {
	if (value === undefined) {
		return undefined;
	}

	if (typeof value === "boolean") {
		return value;
	}

	if (value === "1" || value === "true") {
		return true;
	}

	if (value === "0" || value === "false") {
		return false;
	}

	return undefined;
};

const getCommentViaLocalEnv = () => {
	const env = viteEnv();

	return (
		getProcessEnv("COMMENTVIA_LOCAL") ??
		getProcessEnv("NEXT_PUBLIC_COMMENTVIA_LOCAL") ??
		getProcessEnv("VITE_COMMENTVIA_LOCAL") ??
		env?.VITE_COMMENTVIA_LOCAL
	);
};

const getProcessEnv = (key: string) => {
	try {
		return process.env[key];
	} catch {
		return undefined;
	}
};

const getViteProdEnv = () => {
	const value = viteEnv()?.PROD;

	return parseBooleanEnv(value);
};

const localOverride = parseBooleanEnv(getCommentViaLocalEnv());

export const isLocal =
	localOverride ??
	!(getProcessEnv("NODE_ENV") === "production" || getViteProdEnv());

export const isLive = !isLocal;

const getLocalBrowserBaseUrl = (port: number) => {
	try {
		const browserWindow = globalThis as typeof globalThis & {
			location?: { hostname?: string; protocol?: string };
		};
		if (browserWindow.location?.hostname && browserWindow.location.protocol) {
			return `${browserWindow.location.protocol}//${browserWindow.location.hostname}:${port}`;
		}
	} catch {
		// Fall through to the non-browser loopback default.
	}

	return `http://${"127.0.0.1"}:${port}`;
};

export const getDefaultApiBaseUrl = () =>
	viteEnv()?.VITE_API_URL ??
	getProcessEnv("VITE_API_URL") ??
	getProcessEnv("API_ORIGIN") ??
	(isLive ? productionApiBaseUrl : getLocalBrowserBaseUrl(41412));

export const getDefaultAppBaseUrl = () =>
	viteEnv()?.VITE_APP_URL ??
	getProcessEnv("VITE_APP_URL") ??
	getProcessEnv("APP_ORIGIN") ??
	(isLive ? productionAppBaseUrl : getLocalBrowserBaseUrl(41411));

export const getDefaultWebsiteBaseUrl = () =>
	viteEnv()?.VITE_WEBSITE_URL ??
	getProcessEnv("VITE_WEBSITE_URL") ??
	getProcessEnv("WEBSITE_ORIGIN") ??
	(isLive ? productionWebsiteBaseUrl : getLocalBrowserBaseUrl(41410));

export const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");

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
