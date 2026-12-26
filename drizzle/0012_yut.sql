CREATE TABLE "yut_members" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"room_id" text NOT NULL,
	"team" integer NOT NULL,
	"name" text NOT NULL,
	"seq" bigserial NOT NULL,
	"seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "yut_members_team" CHECK ("yut_members"."team" between 0 and 3)
);
--> statement-breakpoint
CREATE TABLE "yut_rooms" (
	"id" text PRIMARY KEY NOT NULL,
	"state" jsonb NOT NULL,
	"step" integer DEFAULT 0 NOT NULL,
	"roster" integer DEFAULT 0 NOT NULL,
	"until" bigint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "yut_members" ADD CONSTRAINT "yut_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "yut_members" ADD CONSTRAINT "yut_members_room_id_yut_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."yut_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "yut_members_room" ON "yut_members" USING btree ("room_id");--> statement-breakpoint
ALTER TABLE "yut_rooms" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "yut_members" ENABLE ROW LEVEL SECURITY;
