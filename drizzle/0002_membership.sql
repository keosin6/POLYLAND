ALTER TABLE "users" ADD COLUMN "membership_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "membership_attempted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_active_has_nickname" CHECK ("users"."status" <> 'active' or "users"."nickname" is not null);