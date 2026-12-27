ALTER TYPE "public"."point_reason" ADD VALUE 'event';--> statement-breakpoint
CREATE TABLE "event_rewards" (
	"user_id" uuid NOT NULL,
	"event_id" text NOT NULL,
	"mission_id" text NOT NULL,
	"points" integer NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"transaction_id" bigint NOT NULL,
	CONSTRAINT "event_rewards_user_id_event_id_mission_id_pk" PRIMARY KEY("user_id","event_id","mission_id"),
	CONSTRAINT "event_rewards_transaction_id_unique" UNIQUE("transaction_id"),
	CONSTRAINT "event_rewards_positive" CHECK ("event_rewards"."points" > 0)
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "yut_throws" (
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"throws" integer NOT NULL,
	CONSTRAINT "yut_throws_user_id_day_pk" PRIMARY KEY("user_id","day"),
	CONSTRAINT "yut_throws_positive" CHECK ("yut_throws"."throws" > 0)
);
--> statement-breakpoint
ALTER TABLE "event_rewards" ADD CONSTRAINT "event_rewards_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_rewards" ADD CONSTRAINT "event_rewards_transaction_id_point_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."point_transactions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "yut_throws" ADD CONSTRAINT "yut_throws_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "event_rewards" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "yut_throws" ENABLE ROW LEVEL SECURITY;
