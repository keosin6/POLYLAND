import { sql } from "drizzle-orm";
import { bigint, check, date, integer, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { pointTransactions } from "./economy";
import { at, users } from "./identity";

/** 회원과 주민의 친밀도. 주민의 목록은 modules/folk/catalog.ts에 있다. */
export const folkBonds = pgTable(
  "folk_bonds",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    residentId: text("resident_id").notNull(),
    hearts: integer().notNull().default(0),
    /** 마지막으로 인사한 날과 선물한 날(한국 시간). 하루에 한 번만 친밀도가 오른다. */
    metOn: date("met_on"),
    giftedOn: date("gifted_on"),
    /** 선물에 쓴 포인트의 합 */
    spent: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.residentId] }), check("folk_bonds_not_negative", sql`${t.hearts} >= 0 and ${t.spent} >= 0`)],
);

/** 맡은 심부름. 전해 주면 원장 거래가 연결된다. */
export const folkErrands = pgTable(
  "folk_errands",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    day: date().notNull(),
    slot: integer().notNull(),
    giver: text().notNull(),
    receiver: text().notNull(),
    parcel: text().notNull(),
    acceptedAt: at("accepted_at").notNull().defaultNow(),
    reward: integer().notNull(),
    transactionId: bigint("transaction_id", { mode: "number" }).unique().references(() => pointTransactions.id, { onDelete: "restrict" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day, t.slot] }), check("folk_errands_valid", sql`${t.slot} >= 0 and ${t.reward} > 0 and ${t.giver} <> ${t.receiver}`)],
);
