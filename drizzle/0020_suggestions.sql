CREATE TABLE "suggestions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reply" text,
	"replied_by" uuid,
	"replied_at" timestamp with time zone,
	"read_at" timestamp with time zone,
	CONSTRAINT "suggestions_kind" CHECK ("suggestions"."kind" in ('bug', 'idea', 'other')),
	CONSTRAINT "suggestions_reply_complete" CHECK (("suggestions"."reply" is null) = ("suggestions"."replied_at" is null) and ("suggestions"."reply" is null) = ("suggestions"."replied_by" is null))
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "guided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_replied_by_users_id_fk" FOREIGN KEY ("replied_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "suggestions_mine" ON "suggestions" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "suggestions_waiting" ON "suggestions" USING btree ("created_at") WHERE "suggestions"."reply" is null;--> statement-breakpoint
ALTER TABLE "suggestions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- 이미 다니던 회원에게는 처음 안내를 띄우지 않는다. 안내 화면에서 언제든 다시 볼 수 있다.
UPDATE "users" SET "guided_at" = now() WHERE "status" <> 'pending';
