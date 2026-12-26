ALTER TYPE "public"."point_reason" ADD VALUE 'attendance';--> statement-breakpoint
CREATE TABLE "attendance" (
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"streak" integer NOT NULL,
	"reward" integer NOT NULL,
	"transaction_id" bigint NOT NULL,
	CONSTRAINT "attendance_user_id_day_pk" PRIMARY KEY("user_id","day"),
	CONSTRAINT "attendance_transaction_id_unique" UNIQUE("transaction_id"),
	CONSTRAINT "attendance_positive" CHECK ("attendance"."streak" > 0 and "attendance"."reward" > 0)
);
--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_transaction_id_point_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."point_transactions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ENABLE ROW LEVEL SECURITY;
