CREATE TABLE "billing_events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"user_id" text PRIMARY KEY NOT NULL,
	"plan" text DEFAULT 'free' NOT NULL,
	"status" text,
	"polar_customer_id" text,
	"polar_subscription_id" text,
	"current_period_end" timestamp with time zone,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"trial_started_at" timestamp with time zone,
	"comp_until" timestamp with time zone,
	"founding" boolean DEFAULT false NOT NULL,
	"forgiven_overage_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_polar_subscription_id_idx" ON "subscriptions" USING btree ("polar_subscription_id");--> statement-breakpoint
CREATE INDEX "subscriptions_polar_customer_id_idx" ON "subscriptions" USING btree ("polar_customer_id");--> statement-breakpoint
-- Users connected before billing: their reverse trial keeps counting from their first connection (a reconnect
-- rewrites ig_accounts.connected_at, so the start is frozen here once).
INSERT INTO "subscriptions" ("user_id", "plan", "trial_started_at") SELECT "user_id", 'free', min("connected_at") FROM "ig_accounts" GROUP BY "user_id" ON CONFLICT ("user_id") DO NOTHING;