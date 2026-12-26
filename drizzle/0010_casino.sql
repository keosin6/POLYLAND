ALTER TYPE "public"."point_reason" ADD VALUE 'bet';--> statement-breakpoint
ALTER TYPE "public"."point_reason" ADD VALUE 'payout';--> statement-breakpoint
CREATE TABLE "casino_rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"game" text NOT NULL,
	"bet" integer NOT NULL,
	"payout" integer,
	"state" jsonb,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "casino_rounds_amounts" CHECK ("casino_rounds"."bet" >= 0 and ("casino_rounds"."payout" is null or "casino_rounds"."payout" >= 0)),
	CONSTRAINT "casino_rounds_ended" CHECK (("casino_rounds"."payout" is null) = ("casino_rounds"."ended_at" is null)),
	CONSTRAINT "casino_rounds_game" CHECK ("casino_rounds"."game" in ('crash', 'blackjack', 'seotda', 'poker'))
);
--> statement-breakpoint
CREATE TABLE "casino_tables" (
	"id" text PRIMARY KEY NOT NULL,
	"state" jsonb NOT NULL,
	"chips" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "casino_tables_chips_not_negative" CHECK ("casino_tables"."chips" >= 0)
);
--> statement-breakpoint
CREATE TABLE "casino_transfers" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "casino_transfers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"table_id" text NOT NULL,
	"from_user" uuid NOT NULL,
	"to_user" uuid NOT NULL,
	"amount" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "casino_transfers_positive" CHECK ("casino_transfers"."amount" > 0 and "casino_transfers"."from_user" <> "casino_transfers"."to_user")
);
--> statement-breakpoint
ALTER TABLE "casino_rounds" ADD CONSTRAINT "casino_rounds_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "casino_transfers" ADD CONSTRAINT "casino_transfers_table_id_casino_tables_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."casino_tables"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "casino_transfers" ADD CONSTRAINT "casino_transfers_from_user_users_id_fk" FOREIGN KEY ("from_user") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "casino_transfers" ADD CONSTRAINT "casino_transfers_to_user_users_id_fk" FOREIGN KEY ("to_user") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "casino_rounds_one_active" ON "casino_rounds" USING btree ("user_id","game") WHERE "casino_rounds"."payout" is null;--> statement-breakpoint
CREATE INDEX "casino_rounds_history" ON "casino_rounds" USING btree ("user_id","started_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "casino_transfers_recent" ON "casino_transfers" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "casino_rounds" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "casino_tables" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "casino_transfers" ENABLE ROW LEVEL SECURITY;
