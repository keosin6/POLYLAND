ALTER TABLE "casino_rounds" DROP CONSTRAINT "casino_rounds_game";--> statement-breakpoint
ALTER TABLE "duel_results" ADD COLUMN "stake" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "duels" ADD COLUMN "stake" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "casino_rounds" ADD CONSTRAINT "casino_rounds_game" CHECK ("casino_rounds"."game" in ('crash', 'blackjack', 'seotda', 'poker', 'slots', 'roulette', 'dice', 'race', 'plinko', 'hilo', 'chests', 'duel'));--> statement-breakpoint
ALTER TABLE "duel_results" ADD CONSTRAINT "duel_results_stake" CHECK ("duel_results"."stake" >= 0);--> statement-breakpoint
ALTER TABLE "duels" ADD CONSTRAINT "duels_stake" CHECK ("duels"."stake" >= 0);