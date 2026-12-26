ALTER TYPE "public"."point_reason" ADD VALUE 'fine';--> statement-breakpoint
CREATE TABLE "casino_raids" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"round_id" uuid NOT NULL,
	"keys" text[] NOT NULL,
	"status" text DEFAULT 'called' NOT NULL,
	"fine" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	CONSTRAINT "casino_raids_round_id_unique" UNIQUE("round_id"),
	CONSTRAINT "casino_raids_status" CHECK ("casino_raids"."status" in ('called', 'running', 'escaped', 'caught') and ("casino_raids"."status" in ('escaped', 'caught')) = ("casino_raids"."ended_at" is not null)),
	CONSTRAINT "casino_raids_fine" CHECK ("casino_raids"."fine" >= 0 and ("casino_raids"."fine" = 0 or "casino_raids"."status" = 'caught'))
);
--> statement-breakpoint
ALTER TABLE "casino_rounds" DROP CONSTRAINT "casino_rounds_game";--> statement-breakpoint
ALTER TABLE "casino_raids" ADD CONSTRAINT "casino_raids_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "casino_raids" ADD CONSTRAINT "casino_raids_round_id_casino_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."casino_rounds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "casino_raids_one_active" ON "casino_raids" USING btree ("user_id") WHERE "casino_raids"."ended_at" is null;--> statement-breakpoint
CREATE INDEX "casino_raids_recent" ON "casino_raids" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "casino_rounds" ADD CONSTRAINT "casino_rounds_game" CHECK ("casino_rounds"."game" in ('crash', 'blackjack', 'seotda', 'poker', 'slots', 'roulette', 'dice', 'race', 'plinko', 'hilo', 'chests'));--> statement-breakpoint
ALTER TABLE "casino_raids" ENABLE ROW LEVEL SECURITY;
