import { oc } from "@orpc/contract";
import { z } from "zod";
import { ruleStatusSchema } from "./dashboard";
import { appErrors } from "./errors";

/**
 * Rules for the app's editor (design-spec §5.4, §5.5). Namespace `rule` (singular): the old `rules` procedure
 * (GET list in the dashboard shape) stays as it is for deployed clients, and an oRPC key cannot be both a procedure
 * and a namespace. Every procedure needs a session and only ever touches the signed-in user's rules.
 */

const trimmed = (max: number) => z.string().trim().min(1).max(max);

export const ruleKeywordsSchema = z.array(trimmed(40)).min(1).max(20);

/** Per-rule matcher options (`matchComment` in `@commentvia/util`, design-spec §6.3). */
export const ruleMatchOptionsSchema = z.object({
	ignoreAccents: z.boolean().default(true),
	allowTypos: z.boolean().default(true),
	/** BCP 47 locale for case folding (e.g. `tr`). */
	locale: z.string().trim().min(2).max(35).optional(),
});

export const httpsUrlSchema = z
	.string()
	.trim()
	.max(2000)
	.url()
	.refine((value) => value.startsWith("https://"), {
		message: "Use an https:// link.",
	});

/** Hard upper bound; the plan's own limit (`limits.replyVariants`: 3 Free / 10 Pro) is checked by the server. */
export const MAX_REPLY_VARIANTS = 10;

const ruleFieldsSchema = z.object({
	name: trimmed(80).optional(),
	/** Connected account the rule listens on; defaults to the user's first connected account. */
	igAccountId: z.string().min(1).optional(),
	/** The post/Reel (from `media.recent`); null with `nextPost` = armed for the next post. */
	mediaId: z.string().min(1).nullable().optional(),
	/** Permalink of the chosen post (kept in the old `postUrl` field). */
	postUrl: httpsUrlSchema.optional(),
	/** Pro: attach to the account's next post or Reel. */
	nextPost: z.boolean().optional(),
	keywords: ruleKeywordsSchema,
	matchOptions: ruleMatchOptionsSchema.optional(),
	dmMessage: trimmed(1000),
	dmLink: httpsUrlSchema,
	/** Rotating public replies; empty = no public reply. */
	replyVariants: z.array(trimmed(300)).max(MAX_REPLY_VARIANTS).optional(),
	/** Pro: "Ask them to tap first". */
	inboxAssist: z.boolean().optional(),
	/** Pro: "Only send to followers". */
	followersOnly: z.boolean().optional(),
	/** "Name the post in the DM". */
	namePost: z.boolean().optional(),
});

export const ruleCreateInputSchema = ruleFieldsSchema.extend({
	/** Turn the rule on at once (default). Over the plan's live limit: `rule_limit`, nothing is saved. */
	live: z.boolean().default(true),
});

export const ruleUpdateInputSchema = ruleFieldsSchema.partial().extend({
	id: z.string().min(1),
});

export const ruleSchema = z.object({
	id: z.string(),
	name: z.string(),
	igAccountId: z.string().nullable(),
	mediaId: z.string().nullable(),
	postUrl: z.string(),
	nextPost: z.boolean(),
	keywords: z.array(z.string()),
	matchOptions: z.object({
		ignoreAccents: z.boolean(),
		allowTypos: z.boolean(),
		locale: z.string().optional(),
	}),
	dmMessage: z.string(),
	dmLink: z.string(),
	replyVariants: z.array(z.string()),
	inboxAssist: z.boolean(),
	followersOnly: z.boolean(),
	namePost: z.boolean(),
	/** On and listening (status `active` and enabled). */
	live: z.boolean(),
	status: ruleStatusSchema,
	/** Lifetime counters (old columns). */
	sent: z.number(),
	clicks: z.number(),
	/** Today (in the caller's `utcOffsetMinutes`, default UTC) from the Delivery Trail. */
	today: z.object({ sent: z.number(), opened: z.number() }),
	createdAt: z.string(),
	updatedAt: z.string(),
});

export const ruleListPayloadSchema = z.object({
	rules: z.array(ruleSchema),
	/** Rules live now, and the plan's maximum (null = unlimited). */
	liveCount: z.number(),
	liveLimit: z.number().nullable(),
});

export const utcOffsetSchema = z.number().int().min(-840).max(840);

const idInput = z.object({ id: z.string().min(1) });

export const rule = {
	list: oc
		.route({ method: "GET", path: "/rule/list", tags: ["Rules"] })
		.input(
			z.object({ utcOffsetMinutes: utcOffsetSchema.optional() }).optional(),
		)
		.output(ruleListPayloadSchema),
	get: oc
		.route({ method: "GET", path: "/rule/get", tags: ["Rules"] })
		.input(idInput.extend({ utcOffsetMinutes: utcOffsetSchema.optional() }))
		.output(ruleSchema),
	create: oc
		.route({ method: "POST", path: "/rule/create", tags: ["Rules"] })
		.errors({
			rule_limit: appErrors.rule_limit,
			pro_required: appErrors.pro_required,
		})
		.input(ruleCreateInputSchema)
		.output(ruleSchema),
	/** Partial: only the fields sent change. Pro-only fields are refused on Free only when set to true. */
	update: oc
		.route({ method: "POST", path: "/rule/update", tags: ["Rules"] })
		.errors({ pro_required: appErrors.pro_required })
		.input(ruleUpdateInputSchema)
		.output(ruleSchema),
	setLive: oc
		.route({ method: "POST", path: "/rule/set-live", tags: ["Rules"] })
		.errors({ rule_limit: appErrors.rule_limit })
		.input(idInput.extend({ live: z.boolean() }))
		.output(ruleSchema),
	/** Deletes the rule and its Delivery Trail rows. */
	delete: oc
		.route({ method: "POST", path: "/rule/delete", tags: ["Rules"] })
		.input(idInput)
		.output(z.object({ ok: z.literal(true) })),
};

export type Rule = z.infer<typeof ruleSchema>;
export type RuleCreateInput = z.input<typeof ruleCreateInputSchema>;
export type RuleUpdateInput = z.input<typeof ruleUpdateInputSchema>;
/** Parsed (defaults applied), as the server receives them. */
export type RuleCreateData = z.output<typeof ruleCreateInputSchema>;
export type RuleUpdateData = z.output<typeof ruleUpdateInputSchema>;
export type RuleListPayload = z.infer<typeof ruleListPayloadSchema>;
