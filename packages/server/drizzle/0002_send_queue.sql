CREATE TYPE "public"."send_job_kind" AS ENUM('private_reply', 'link_message', 'follow_prompt', 'public_reply');--> statement-breakpoint
CREATE TABLE "send_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"ig_account_id" text NOT NULL,
	"reply_event_id" text NOT NULL,
	"kind" "send_job_kind" NOT NULL,
	"recipient_id" text,
	"run_after" timestamp with time zone DEFAULT now() NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"locked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usage_monthly" (
	"ig_account_id" text NOT NULL,
	"month" text NOT NULL,
	"dms_sent" integer DEFAULT 0 NOT NULL,
	"forgiven_at" timestamp with time zone,
	CONSTRAINT "usage_monthly_ig_account_id_month_pk" PRIMARY KEY("ig_account_id","month")
);
--> statement-breakpoint
ALTER TABLE "reply_events" ALTER COLUMN "rule_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "ig_accounts" ADD COLUMN "pacing_state" jsonb;--> statement-breakpoint
ALTER TABLE "keyword_rules" ADD COLUMN "armed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reply_events" ADD COLUMN "link_code" text;--> statement-breakpoint
ALTER TABLE "send_jobs" ADD CONSTRAINT "send_jobs_ig_account_id_ig_accounts_id_fk" FOREIGN KEY ("ig_account_id") REFERENCES "public"."ig_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "send_jobs" ADD CONSTRAINT "send_jobs_reply_event_id_reply_events_id_fk" FOREIGN KEY ("reply_event_id") REFERENCES "public"."reply_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_monthly" ADD CONSTRAINT "usage_monthly_ig_account_id_ig_accounts_id_fk" FOREIGN KEY ("ig_account_id") REFERENCES "public"."ig_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "send_jobs_run_after_idx" ON "send_jobs" USING btree ("run_after");--> statement-breakpoint
CREATE INDEX "send_jobs_ig_account_id_idx" ON "send_jobs" USING btree ("ig_account_id");--> statement-breakpoint
CREATE INDEX "send_jobs_reply_event_id_idx" ON "send_jobs" USING btree ("reply_event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reply_events_link_code_idx" ON "reply_events" USING btree ("link_code");