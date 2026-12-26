ALTER TYPE "public"."avatar_slot" ADD VALUE 'back';--> statement-breakpoint
ALTER TYPE "public"."avatar_slot" ADD VALUE 'hand';--> statement-breakpoint
ALTER TYPE "public"."avatar_slot" ADD VALUE 'pet';--> statement-breakpoint
ALTER TABLE "avatar_equips" DROP CONSTRAINT "avatar_equips_slot_match";
--> statement-breakpoint
ALTER TABLE "avatar_equips" ADD CONSTRAINT "avatar_equips_slot_match" FOREIGN KEY ("item_id","slot") REFERENCES "public"."items"("id","slot") ON DELETE no action ON UPDATE cascade;