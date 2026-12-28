import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { at, users } from "./identity";

/** 운영실에서 올린 공지. 고치지 않고, 잘못 올렸으면 내리고 다시 올린다. */
export const notices = pgTable(
  "notices",
  {
    id: uuid().primaryKey(),
    title: text().notNull(),
    body: text().notNull(),
    authorId: uuid("author_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    createdAt: at("created_at").notNull().defaultNow(),
    /** 이때까지 광장에 띄운다. 지나면 지난 공지에서 볼 수 있다. */
    endsAt: at("ends_at").notNull(),
    /** 내린 공지는 아무 데도 보이지 않는다. */
    removedAt: at("removed_at"),
  },
  (t) => [index("notices_recent").on(t.createdAt.desc()), check("notices_period", sql`${t.endsAt} > ${t.createdAt}`)],
);

/** 공지 화면을 마지막으로 본 때. 이보다 새 소식만 광장에서 알린다. */
export const noticeSeen = pgTable("notice_seen", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "restrict" }),
  seenAt: at("seen_at").notNull(),
});

/** 운영실에서 보낸 포인트. 받은 사람마다의 거래는 원장에 "grant:<id>:<회원 id>" 키로 남는다. */
export const pointGrants = pgTable(
  "point_grants",
  {
    /** 화면이 단추를 펼칠 때 만드는 값이라, 같은 요청이 다시 와도 한 번만 보낸다. */
    id: uuid().primaryKey(),
    actorId: uuid("actor_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    everyone: boolean().notNull(),
    /** 한 사람이 받은 포인트 */
    amount: integer().notNull(),
    people: integer().notNull(),
    message: text().notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [check("point_grants_positive", sql`${t.amount} > 0 and ${t.people} > 0`)],
);
