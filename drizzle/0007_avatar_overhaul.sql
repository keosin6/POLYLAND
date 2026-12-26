ALTER TYPE "public"."item_source" ADD VALUE 'box';--> statement-breakpoint
ALTER TYPE "public"."point_reason" ADD VALUE 'box';--> statement-breakpoint
CREATE TABLE "box_opens" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"box_id" text NOT NULL,
	"item_id" text NOT NULL,
	"price" integer NOT NULL,
	"transaction_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "box_opens_transaction_id_unique" UNIQUE("transaction_id"),
	CONSTRAINT "box_opens_no_repeat" UNIQUE("user_id","item_id"),
	CONSTRAINT "box_opens_price_positive" CHECK ("box_opens"."price" > 0)
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "hair_color" text;--> statement-breakpoint
ALTER TABLE "box_opens" ADD CONSTRAINT "box_opens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "box_opens" ADD CONSTRAINT "box_opens_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "box_opens" ADD CONSTRAINT "box_opens_transaction_id_point_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."point_transactions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_hair_color" CHECK ("users"."hair_color" ~ '^#[0-9a-f]{6}$');--> statement-breakpoint
ALTER TABLE "box_opens" ENABLE ROW LEVEL SECURITY;
