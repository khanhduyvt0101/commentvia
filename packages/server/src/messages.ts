/**
 * What CommentVia sends on a creator's behalf (pure, no I/O): the DM text with the tracked link, the free-plan
 * branding line, the Inbox Assist tap-first and follow-first messages, and the rotating public reply. The fixed texts
 * come in the creator's language (`src/message-texts.ts`, English by default); the creator's own text is sent as is.
 */
import type { OutgoingMessage } from "./graph-client";
import { type MessageLanguage, MESSAGE_TEXTS, textsFor } from "./message-texts";

/** Default public reply: tells people who do not follow the account where the DM landed (design-spec §5.5). */
export const DEFAULT_PUBLIC_REPLY = MESSAGE_TEXTS.en.publicReply;
export const BRANDING_LINE = MESSAGE_TEXTS.en.branding;
/** Quick-reply payload of the Inbox Assist tap: `cv_link:<reply event id>`. */
export const TAP_PREFIX = "cv_link:";

type DmRule = { dmMessage: string; dmLink: string };

const isWebLink = (value: string) => /^https?:\/\//i.test(value.trim());

/** Removes the creator's raw link from the message (the tracked link or the tap replaces it). */
const withoutLink = (rule: DmRule) =>
	rule.dmLink
		? rule.dmMessage.split(rule.dmLink).join("").trim()
		: rule.dmMessage.trim();

/**
 * The DM with the link: the creator's message with their link swapped for the tracked `/l/<code>` link (appended
 * when the message does not contain it), plus the branding line on the Free plan.
 */
export const composeDm = (
	rule: DmRule,
	options: {
		trackedLink: string | null;
		branding: boolean;
		language?: MessageLanguage;
	},
): string => {
	const link =
		options.trackedLink && isWebLink(rule.dmLink) ? options.trackedLink : null;
	let body = rule.dmMessage.trim();
	if (link) {
		body = body.includes(rule.dmLink)
			? body.split(rule.dmLink).join(link)
			: [body, link].filter(Boolean).join("\n\n");
	}
	return options.branding
		? `${body}\n\n${textsFor(options.language).branding}`
		: body;
};

/** Inbox Assist "Ask them to tap first": the private reply carries a button instead of the link. */
export const tapFirstMessage = (
	rule: DmRule,
	replyEventId: string,
	language?: MessageLanguage,
): OutgoingMessage => {
	const texts = textsFor(language);
	return {
		text: [withoutLink(rule), texts.tapFirst].filter(Boolean).join("\n\n"),
		quickReplies: [
			{ title: texts.tapButton, payload: `${TAP_PREFIX}${replyEventId}` },
		],
	};
};

/** "Only send to followers": the tap came from someone who does not follow the account (one retry button). */
export const followPromptMessage = (
	username: string,
	replyEventId: string,
	language?: MessageLanguage,
): OutgoingMessage => {
	const texts = textsFor(language);
	return {
		text: texts.followPrompt
			.replace("{username}", username)
			.replace("{button}", texts.tapAgain),
		quickReplies: [
			{ title: texts.tapAgain, payload: `${TAP_PREFIX}${replyEventId}` },
		],
	};
};

/**
 * Rotating public reply: the rule's variants (at most the plan's number), else its old single reply, else the
 * default with the Requests hint. `turn` picks the variant (the rule's sent count).
 */
export const pickPublicReply = (
	rule: { replyVariants: string[] | null; publicReply: string },
	turn: number,
	maxVariants: number,
	language?: MessageLanguage,
): string => {
	const fallback = textsFor(language).publicReply;
	const variants = (rule.replyVariants ?? [])
		.map((variant) => variant.trim())
		.filter(Boolean)
		.slice(0, Math.max(1, maxVariants));
	if (variants.length === 0) {
		return rule.publicReply.trim() || fallback;
	}
	return variants[Math.abs(turn) % variants.length] ?? fallback;
};
