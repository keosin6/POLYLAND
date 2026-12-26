ALTER TYPE "public"."point_reason" ADD VALUE 'errand';--> statement-breakpoint
ALTER TYPE "public"."point_reason" ADD VALUE 'gift';--> statement-breakpoint
CREATE TABLE "folk_bonds" (
	"user_id" uuid NOT NULL,
	"resident_id" text NOT NULL,
	"hearts" integer DEFAULT 0 NOT NULL,
	"met_on" date,
	"gifted_on" date,
	"spent" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "folk_bonds_user_id_resident_id_pk" PRIMARY KEY("user_id","resident_id"),
	CONSTRAINT "folk_bonds_not_negative" CHECK ("folk_bonds"."hearts" >= 0 and "folk_bonds"."spent" >= 0)
);
--> statement-breakpoint
CREATE TABLE "folk_errands" (
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"slot" integer NOT NULL,
	"giver" text NOT NULL,
	"receiver" text NOT NULL,
	"parcel" text NOT NULL,
	"accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reward" integer NOT NULL,
	"transaction_id" bigint,
	CONSTRAINT "folk_errands_user_id_day_slot_pk" PRIMARY KEY("user_id","day","slot"),
	CONSTRAINT "folk_errands_transaction_id_unique" UNIQUE("transaction_id"),
	CONSTRAINT "folk_errands_valid" CHECK ("folk_errands"."slot" >= 0 and "folk_errands"."reward" > 0 and "folk_errands"."giver" <> "folk_errands"."receiver")
);
--> statement-breakpoint
ALTER TABLE "folk_bonds" ADD CONSTRAINT "folk_bonds_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folk_errands" ADD CONSTRAINT "folk_errands_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folk_errands" ADD CONSTRAINT "folk_errands_transaction_id_point_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."point_transactions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folk_bonds" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "folk_errands" ENABLE ROW LEVEL SECURITY;
