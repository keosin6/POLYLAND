import { sql } from "drizzle-orm";
import { bigint, check, date, integer, jsonb, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { pointTransactions } from "./economy";
import { at, users } from "./identity";

/** 운영실에서 바꾸는 설정. 한 가지가 한 행이다. */
export const settings = pgTable("settings", { key: text().primaryKey(), value: jsonb().notNull(), updatedAt: at("updated_at").notNull().defaultNow() });

/** 지급한 이벤트 보상. 이벤트의 목록과 기간은 modules/events/catalog.ts에 있고, 진행도는 기록에서 계산한다. */
export const eventRewards = pgTable(
  "event_rewards",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    eventId: text("event_id").notNull(),
    missionId: text("mission_id").notNull(),
    points: integer().notNull(),
    grantedAt: at("granted_at").notNull().defaultNow(),
    transactionId: bigint("transaction_id", { mode: "number" }).notNull().unique().references(() => pointTransactions.id, { onDelete: "restrict" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.eventId, t.missionId] }), check("event_rewards_positive", sql`${t.points} > 0`)],
);

/** 하루에 직접 던진 윷의 수. 시간이 지나 저절로 던져진 것은 세지 않는다. */
export const yutThrows = pgTable(
  "yut_throws",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    /** 한국 시간 날짜 */
    day: date().notNull(),
    throws: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] }), check("yut_throws_positive", sql`${t.throws} > 0`)],
);
