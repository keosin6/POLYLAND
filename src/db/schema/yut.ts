import { bigint, bigserial, check, index, integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { at, users } from "./identity";

/**
 * 윷놀이 마당. 여럿이 몇 초마다 묻기 때문에, 바뀌었는지는 작은 칸(step, roster, until)만 보고 안다.
 * step은 판이, roster는 명단이 바뀔 때마다 커진다. until(ms)이 지나면 누군가 물을 때 다음 일을 진행한다.
 */
export const yutRooms = pgTable("yut_rooms", {
  id: text().primaryKey(),
  state: jsonb().notNull(),
  step: integer().notNull().default(0),
  roster: integer().notNull().default(0),
  until: bigint({ mode: "number" }).notNull().default(0),
});

/** 편에 든 사람. 한 사람은 한 마당에만 든다. 구경만 하는 사람은 남기지 않는다. */
export const yutMembers = pgTable(
  "yut_members",
  {
    userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    roomId: text("room_id").notNull().references(() => yutRooms.id, { onDelete: "cascade" }),
    team: integer().notNull(),
    name: text().notNull(),
    seq: bigserial({ mode: "number" }).notNull(),
    seenAt: at("seen_at").notNull().defaultNow(),
  },
  (t) => [index("yut_members_room").on(t.roomId), check("yut_members_team", sql`${t.team} between 0 and 3`)],
);
