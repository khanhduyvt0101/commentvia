/**
 * What CommentVia sends on a creator's behalf (pure, no I/O): the DM text with the tracked link, the free-plan
 * branding line, the Inbox Assist tap-first and follow-first messages, and the rotating public reply.
 */
import type { OutgoingMessage } from "./graph-client";

/** Default public reply: tells people who do not follow the account where the DM landed (design-spec §5.5). */
export const DEFAULT_PUBLIC_REPLY =
	"Sent! If you don't follow me yet, check your message Requests 💌";
export const BRANDING_LINE =
	"Sent with CommentVia · https://commentvia.com/?ref=dm";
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
	options: { trackedLink: string | null; branding: boolean },
): string => {
	const link =
		options.trackedLink && isWebLink(rule.dmLink) ? options.trackedLink : null;
	let body = rule.dmMessage.trim();
	if (link) {
		body = body.includes(rule.dmLink)
			? body.split(rule.dmLink).join(link)
			: [body, link].filter(Boolean).join("\n\n");
	}
	return options.branding ? `${body}\n\n${BRANDING_LINE}` : body;
};

/** Inbox Assist "Ask them to tap first": the private reply carries a button instead of the link. */
export const tapFirstMessage = (
	rule: DmRule,
	replyEventId: string,
): OutgoingMessage => ({
	text: [withoutLink(rule), "Tap below and I'll send you the link 👇"]
		.filter(Boolean)
		.join("\n\n"),
	quickReplies: [
		{ title: "Send me the link", payload: `${TAP_PREFIX}${replyEventId}` },
	],
});

/** "Only send to followers": the tap came from someone who does not follow the account (one retry button). */
export const followPromptMessage = (
	username: string,
	replyEventId: string,
): OutgoingMessage => ({
	text: `Follow @${username} first, then tap "Tap again" and I'll send you the link.`,
	quickReplies: [
		{ title: "Tap again", payload: `${TAP_PREFIX}${replyEventId}` },
	],
});

/**
 * Rotating public reply: the rule's variants (at most the plan's number), else its old single reply, else the
 * default with the Requests hint. `turn` picks the variant (the rule's sent count).
 */
export const pickPublicReply = (
	rule: { replyVariants: string[] | null; publicReply: string },
	turn: number,
	maxVariants: number,
): string => {
	const variants = (rule.replyVariants ?? [])
		.map((variant) => variant.trim())
		.filter(Boolean)
		.slice(0, Math.max(1, maxVariants));
	if (variants.length === 0) {
		return rule.publicReply.trim() || DEFAULT_PUBLIC_REPLY;
	}
	return variants[Math.abs(turn) % variants.length] ?? DEFAULT_PUBLIC_REPLY;
};
