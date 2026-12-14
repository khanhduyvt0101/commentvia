import { sql } from "drizzle-orm";
import {
	boolean,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
} from "drizzle-orm/pg-core";

export const ruleStatus = pgEnum("rule_status", ["active", "paused", "review"]);

export const replyStatus = pgEnum("reply_status", [
	"delivered",
	"needs review",
	"failed",
	"queued",
	"sent",
	"opened",
	"held",
	"expired",
	"skipped",
]);

export const igAccountStatus = pgEnum("ig_account_status", [
	"connected",
	"needs_reconnect",
	"disconnected",
]);

export const sendJobKind = pgEnum("send_job_kind", [
	"private_reply",
	"link_message",
	"follow_prompt",
	"public_reply",
]);

const timestamptz = (name: string) =>
	timestamp(name, { mode: "date", withTimezone: true });

/**
 * One connected Instagram professional account (Instagram API with Instagram Login). `user_id` is the better-auth
 * user id; the long-lived token is stored AES-256-GCM encrypted (`src/crypto.ts`), never in clear text.
 */
export const igAccounts = pgTable(
	"ig_accounts",
	{
		id: text("id").primaryKey(),
		userId: text("user_id").notNull(),
		igUserId: text("ig_user_id").notNull(),
		// App-scoped id from /me `id` (what Meta's data-deletion callback may send); `ig_user_id` is the webhook id.
		appScopedId: text("app_scoped_id"),
		username: text("username").notNull(),
		accessTokenEnc: text("access_token_enc").notNull(),
		tokenExpiresAt: timestamptz("token_expires_at"),
		status: igAccountStatus("status").notNull().default("connected"),
		lastWebhookAt: timestamptz("last_webhook_at"),
		// Send pacing token bucket (`@commentvia/util` pacing: { tokens, updatedAt }); null = full burst (0002).
		pacingState: jsonb("pacing_state").$type<{
			tokens: number;
			updatedAt: number;
		}>(),
		connectedAt: timestamptz("connected_at").notNull().defaultNow(),
		updatedAt: timestamptz("updated_at")
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		uniqueIndex("ig_accounts_ig_user_id_idx").on(table.igUserId),
		index("ig_accounts_user_id_idx").on(table.userId),
	],
);

/** Single-use OAuth `state` values bound to the signed-in session (CSRF guard for `/meta/oauth/callback`). */
export const oauthStates = pgTable(
	"oauth_states",
	{
		// sha256 of the state sent to Instagram; the raw value is never stored.
		stateHash: text("state_hash").primaryKey(),
		userId: text("user_id").notNull(),
		sessionId: text("session_id").notNull(),
		provider: text("provider").notNull().default("instagram"),
		expiresAt: timestamptz("expires_at").notNull(),
		createdAt: timestamptz("created_at").notNull().defaultNow(),
	},
	(table) => [index("oauth_states_expires_at_idx").on(table.expiresAt)],
);

export const keywordRules = pgTable(
	"keyword_rules",
	{
		id: text("id").primaryKey(),
		name: text("name").notNull(),
		postUrl: text("post_url").notNull(),
		keyword: text("keyword").notNull(),
		dmLink: text("dm_link").notNull(),
		dmMessage: text("dm_message").notNull(),
		publicReply: text("public_reply").notNull(),
		status: ruleStatus("status").notNull().default("active"),
		enabled: boolean("enabled").notNull().default(true),
		sent: integer("sent").notNull().default(0),
		clicks: integer("clicks").notNull().default(0),
		// Tenancy and the rule engine (migration 0001). Rows with user_id null (old demo rows) are hidden from everyone.
		userId: text("user_id"),
		igAccountId: text("ig_account_id"),
		mediaId: text("media_id"),
		nextPost: boolean("next_post").notNull().default(false),
		keywords: text("keywords").array(),
		matchOptions: jsonb("match_options")
			.$type<Record<string, unknown>>()
			.notNull()
			.default(sql`'{}'::jsonb`),
		replyVariants: text("reply_variants").array(),
		inboxAssist: boolean("inbox_assist").notNull().default(false),
		followersOnly: boolean("followers_only").notNull().default(false),
		namePost: boolean("name_post").notNull().default(true),
		// When a `next_post` rule was (re-)armed; null falls back to created_at (migration 0002).
		armedAt: timestamptz("armed_at"),
		createdAt: timestamp("created_at", {
			mode: "date",
			withTimezone: true,
		})
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", {
			mode: "date",
			withTimezone: true,
		})
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		index("keyword_rules_keyword_idx").on(table.keyword),
		index("keyword_rules_status_idx").on(table.status),
		index("keyword_rules_user_id_idx").on(table.userId),
		index("keyword_rules_ig_account_id_idx").on(table.igAccountId),
	],
);

export const replyEvents = pgTable(
	"reply_events",
	{
		id: text("id").primaryKey(),
		// Null for comments no rule matched (`skipped: no_match`, `own_comment`; migration 0002).
		ruleId: text("rule_id").references(() => keywordRules.id, {
			onDelete: "cascade",
		}),
		viewer: text("viewer").notNull(),
		comment: text("comment").notNull(),
		reply: text("reply").notNull(),
		status: replyStatus("status").notNull().default("delivered"),
		timeLabel: text("time_label").notNull(),
		igAccountId: text("ig_account_id"),
		commentId: text("comment_id"),
		mediaId: text("media_id"),
		commenterId: text("commenter_id"),
		matchKind: text("match_kind"),
		reason: text("reason"),
		commentCreatedAt: timestamptz("comment_created_at"),
		queuedAt: timestamptz("queued_at"),
		sentAt: timestamptz("sent_at"),
		openedAt: timestamptz("opened_at"),
		dmMessageId: text("dm_message_id"),
		// Short code of the tracked link `/l/:code` (migration 0002).
		linkCode: text("link_code"),
		receivedAt: timestamp("received_at", {
			mode: "date",
			withTimezone: true,
		})
			.notNull()
			.defaultNow(),
		createdAt: timestamp("created_at", {
			mode: "date",
			withTimezone: true,
		})
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("reply_events_received_at_idx").on(table.receivedAt),
		index("reply_events_rule_id_idx").on(table.ruleId),
		uniqueIndex("reply_events_comment_id_idx").on(table.commentId),
		index("reply_events_ig_account_id_idx").on(table.igAccountId),
		uniqueIndex("reply_events_link_code_idx").on(table.linkCode),
	],
);

/**
 * The send queue (migration 0002): one row per pending Instagram call. The worker (`src/worker.ts`) claims due rows
 * with `FOR UPDATE SKIP LOCKED` and deletes them when done; `recipient_id` is the IGSID for link/follow messages.
 */
export const sendJobs = pgTable(
	"send_jobs",
	{
		id: text("id").primaryKey(),
		igAccountId: text("ig_account_id")
			.notNull()
			.references(() => igAccounts.id, { onDelete: "cascade" }),
		replyEventId: text("reply_event_id")
			.notNull()
			.references(() => replyEvents.id, { onDelete: "cascade" }),
		kind: sendJobKind("kind").notNull(),
		recipientId: text("recipient_id"),
		runAfter: timestamptz("run_after").notNull().defaultNow(),
		attempts: integer("attempts").notNull().default(0),
		lastError: text("last_error"),
		lockedAt: timestamptz("locked_at"),
		createdAt: timestamptz("created_at").notNull().defaultNow(),
	},
	(table) => [
		index("send_jobs_run_after_idx").on(table.runAfter),
		index("send_jobs_ig_account_id_idx").on(table.igAccountId),
		index("send_jobs_reply_event_id_idx").on(table.replyEventId),
	],
);

/** DMs sent per account per UTC month (`YYYY-MM`) for the Free cap; `forgiven_at` marks the one forgiven month. */
export const usageMonthly = pgTable(
	"usage_monthly",
	{
		igAccountId: text("ig_account_id")
			.notNull()
			.references(() => igAccounts.id, { onDelete: "cascade" }),
		month: text("month").notNull(),
		dmsSent: integer("dms_sent").notNull().default(0),
		forgivenAt: timestamptz("forgiven_at"),
	},
	(table) => [primaryKey({ columns: [table.igAccountId, table.month] })],
);

/**
 * Billing state per user (migration 0003, `src/subscriptions.ts`). One row per user, written by the Polar webhook
 * (`src/polar-webhook.ts`), the first Instagram connection (`trial_started_at`, set once, never reset on reconnect)
 * and the host scripts (`comp_until`, plan `owner`). `plan`: `free | owner | pro_monthly | pro_yearly |
 * pro_founding_yearly`; `status` is Polar's subscription status (`revoked` when access ended early).
 */
export const subscriptions = pgTable(
	"subscriptions",
	{
		userId: text("user_id").primaryKey(),
		plan: text("plan").notNull().default("free"),
		status: text("status"),
		polarCustomerId: text("polar_customer_id"),
		polarSubscriptionId: text("polar_subscription_id"),
		currentPeriodEnd: timestamptz("current_period_end"),
		cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
		trialStartedAt: timestamptz("trial_started_at"),
		compUntil: timestamptz("comp_until"),
		founding: boolean("founding").notNull().default(false),
		forgivenOverageAt: timestamptz("forgiven_overage_at"),
		updatedAt: timestamptz("updated_at")
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		uniqueIndex("subscriptions_polar_subscription_id_idx").on(
			table.polarSubscriptionId,
		),
		index("subscriptions_polar_customer_id_idx").on(table.polarCustomerId),
	],
);

/** Polar webhook deliveries already applied (`webhook-id`), so a replay changes nothing (migration 0003). */
export const billingEvents = pgTable("billing_events", {
	id: text("id").primaryKey(),
	type: text("type").notNull(),
	receivedAt: timestamptz("received_at").notNull().defaultNow(),
});

export const activityDaily = pgTable("activity_daily", {
	day: text("day").primaryKey(),
	comments: integer("comments").notNull().default(0),
	dms: integer("dms").notNull().default(0),
	clicks: integer("clicks").notNull().default(0),
});

export type InsertKeywordRule = typeof keywordRules.$inferInsert;
export type SelectKeywordRule = typeof keywordRules.$inferSelect;
export type InsertReplyEvent = typeof replyEvents.$inferInsert;
export type SelectReplyEvent = typeof replyEvents.$inferSelect;
export type InsertIgAccount = typeof igAccounts.$inferInsert;
export type SelectIgAccount = typeof igAccounts.$inferSelect;
export type SelectSendJob = typeof sendJobs.$inferSelect;
export type InsertActivityPoint = typeof activityDaily.$inferInsert;
export type SelectActivityPoint = typeof activityDaily.$inferSelect;
