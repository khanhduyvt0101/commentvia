import { oc } from "@orpc/contract";
import { z } from "zod";
import { appErrors } from "./errors";
import { ruleKeywordsSchema, ruleMatchOptionsSchema } from "./rule";

/** One post/Reel of the connected account, for the rule editor's post picker (design-spec §5.5). */
export const mediaItemSchema = z.object({
	id: z.string(),
	/** First 80 characters of the caption ("" when none). */
	caption: z.string(),
	mediaType: z.string(),
	/** Image to show in the tile: `thumbnail_url` for videos, else `media_url`; null when Instagram sends none. */
	thumbnailUrl: z.string().nullable(),
	mediaUrl: z.string().nullable(),
	permalink: z.string().nullable(),
	timestamp: z.string().nullable(),
});

export const mediaRecentPayloadSchema = z.object({
	igAccountId: z.string(),
	username: z.string(),
	items: z.array(mediaItemSchema),
});

const instagramErrors = {
	not_connected: appErrors.not_connected,
	connection_expired: appErrors.connection_expired,
	instagram_error: appErrors.instagram_error,
};

export const media = {
	recent: oc
		.route({ method: "GET", path: "/media/recent", tags: ["Media"] })
		.errors(instagramErrors)
		.input(
			z
				.object({
					igAccountId: z.string().min(1).optional(),
					limit: z.number().int().min(1).max(50).default(24),
				})
				.optional(),
		)
		.output(mediaRecentPayloadSchema),
};

export const scanMediaSchema = mediaItemSchema.extend({
	/** Matching comments from the last 7 days that CommentVia has not answered. */
	found: z.number(),
	/** Of those, the ones whose 7-day reply window closes within 24 hours. */
	expiringToday: z.number(),
});

export const scanPayloadSchema = z.object({
	found: z.number(),
	expiringToday: z.number(),
	/** Distinct commenters behind `found`. */
	people: z.number(),
	/** Matches per day, 7 entries, oldest first (index 6 = the last 24 hours); for the scan timeline. */
	perDay: z.array(z.number()),
	perMedia: z.array(scanMediaSchema),
	scannedMedia: z.number(),
	scannedComments: z.number(),
});

/**
 * Missed-comment scan (design-spec §5.1 step 3, §6.5): reads the last 7 days of comments on the account's recent
 * posts, runs `matchComment` with the given keywords and only COUNTS (dry run; nothing is sent).
 * TODO(scan.send): sending to past comments waits for the live check in docs/meta-behaviour.md (private replies to
 * comments made before the account connected are unverified); no endpoint until then.
 */
export const scan = {
	run: oc
		.route({ method: "POST", path: "/scan/run", tags: ["Scan"] })
		.errors(instagramErrors)
		.input(
			z.object({
				keywords: ruleKeywordsSchema,
				matchOptions: ruleMatchOptionsSchema.optional(),
				igAccountId: z.string().min(1).optional(),
				/** Limit to these posts (default: the account's most recent ones). */
				mediaIds: z.array(z.string().min(1)).max(25).optional(),
			}),
		)
		.output(scanPayloadSchema),
};

export type MediaItem = z.infer<typeof mediaItemSchema>;
export type MediaRecentPayload = z.infer<typeof mediaRecentPayloadSchema>;
export type ScanPayload = z.infer<typeof scanPayloadSchema>;
