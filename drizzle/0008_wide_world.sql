CREATE TABLE "plaza_presence" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"nickname" text NOT NULL,
	"look" text[] NOT NULL,
	"trail" jsonb NOT NULL,
	"active_until" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plaza_usage" (
	"day" date PRIMARY KEY NOT NULL,
	"requests" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "outfit_main" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "outfit_sub" text;--> statement-breakpoint
ALTER TABLE "plaza_presence" ADD CONSTRAINT "plaza_presence_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_outfit_colors" CHECK ("users"."outfit_main" ~ '^#[0-9a-f]{6}$' and "users"."outfit_sub" ~ '^#[0-9a-f]{6}$');--> statement-breakpoint
ALTER TABLE "plaza_presence" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "plaza_usage" ENABLE ROW LEVEL SECURITY;
