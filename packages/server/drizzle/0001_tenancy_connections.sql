CREATE TYPE "public"."ig_account_status" AS ENUM('connected', 'needs_reconnect', 'disconnected');--> statement-breakpoint
ALTER TYPE "public"."reply_status" ADD VALUE 'queued';--> statement-breakpoint
ALTER TYPE "public"."reply_status" ADD VALUE 'sent';--> statement-breakpoint
ALTER TYPE "public"."reply_status" ADD VALUE 'opened';--> statement-breakpoint
ALTER TYPE "public"."reply_status" ADD VALUE 'held';--> statement-breakpoint
ALTER TYPE "public"."reply_status" ADD VALUE 'expired';--> statement-breakpoint
ALTER TYPE "public"."reply_status" ADD VALUE 'skipped';--> statement-breakpoint
CREATE TABLE "ig_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"ig_user_id" text NOT NULL,
	"app_scoped_id" text,
	"username" text NOT NULL,
	"access_token_enc" text NOT NULL,
	"token_expires_at" timestamp with time zone,
	"status" "ig_account_status" DEFAULT 'connected' NOT NULL,
	"last_webhook_at" timestamp with time zone,
	"connected_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oauth_states" (
	"state_hash" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"session_id" text NOT NULL,
	"provider" text DEFAULT 'instagram' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "user_id" text;--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "ig_account_id" text;--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "media_id" text;--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "next_post" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "keywords" text[];--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "match_options" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "reply_variants" text[];--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "inbox_assist" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "followers_only" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "name_post" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "ig_account_id" text;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "comment_id" text;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "media_id" text;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "commenter_id" text;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "match_kind" text;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "reason" text;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "comment_created_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "queued_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "opened_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "dm_message_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "ig_accounts_ig_user_id_idx" ON "ig_accounts" USING btree ("ig_user_id");--> statement-breakpoint
CREATE INDEX "ig_accounts_user_id_idx" ON "ig_accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "oauth_states_expires_at_idx" ON "oauth_states" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "keyword_rules_user_id_idx" ON "keyword_rules" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "keyword_rules_ig_account_id_idx" ON "keyword_rules" USING btree ("ig_account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reply_events_comment_id_idx" ON "reply_events" USING btree ("comment_id");--> statement-breakpoint
CREATE INDEX "reply_events_ig_account_id_idx" ON "reply_events" USING btree ("ig_account_id");--> statement-breakpoint
-- Backfill: every existing rule keeps its single keyword in the new list (old column kept for old clients).
UPDATE "keyword_rules" SET "keywords" = ARRAY["keyword"] WHERE "keywords" IS NULL;
