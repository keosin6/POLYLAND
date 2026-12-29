ALTER TYPE "public"."item_rarity" ADD VALUE 'mythic';--> statement-breakpoint
ALTER TABLE "game_runs" ADD COLUMN "bonus" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "game_runs" ADD CONSTRAINT "game_runs_bonus_part" CHECK ("game_runs"."bonus" between 0 and "game_runs"."reward");