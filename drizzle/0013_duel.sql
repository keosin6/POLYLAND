CREATE TABLE "duel_results" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"game_id" text NOT NULL,
	"first_id" uuid NOT NULL,
	"second_id" uuid NOT NULL,
	"winner_id" uuid,
	"reason" text NOT NULL,
	"moves" integer NOT NULL,
	"ended_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "duel_results_two" CHECK ("duel_results"."first_id" <> "duel_results"."second_id"),
	CONSTRAINT "duel_results_winner" CHECK ("duel_results"."winner_id" is null or "duel_results"."winner_id" in ("duel_results"."first_id", "duel_results"."second_id"))
);
--> statement-breakpoint
CREATE TABLE "duel_seats" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"duel_id" uuid NOT NULL,
	"seat" smallint NOT NULL,
	"seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "duel_seats_place" UNIQUE("duel_id","seat"),
	CONSTRAINT "duel_seats_seat" CHECK ("duel_seats"."seat" in (0, 1))
);
--> statement-breakpoint
CREATE TABLE "duels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" text NOT NULL,
	"phase" text DEFAULT 'wait' NOT NULL,
	"state" jsonb NOT NULL,
	"step" integer DEFAULT 0 NOT NULL,
	"until" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "duels_phase" CHECK ("duels"."phase" in ('wait', 'play', 'over'))
);
--> statement-breakpoint
ALTER TABLE "duel_results" ADD CONSTRAINT "duel_results_first_id_users_id_fk" FOREIGN KEY ("first_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duel_results" ADD CONSTRAINT "duel_results_second_id_users_id_fk" FOREIGN KEY ("second_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duel_results" ADD CONSTRAINT "duel_results_winner_id_users_id_fk" FOREIGN KEY ("winner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duel_seats" ADD CONSTRAINT "duel_seats_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duel_seats" ADD CONSTRAINT "duel_seats_duel_id_duels_id_fk" FOREIGN KEY ("duel_id") REFERENCES "public"."duels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "duel_results_first" ON "duel_results" USING btree ("first_id");--> statement-breakpoint
CREATE INDEX "duel_results_second" ON "duel_results" USING btree ("second_id");--> statement-breakpoint
CREATE INDEX "duels_open" ON "duels" USING btree ("game_id","phase");--> statement-breakpoint
ALTER TABLE "duels" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "duel_seats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "duel_results" ENABLE ROW LEVEL SECURITY;
