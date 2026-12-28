import { date, integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import type { TrailPoint } from "@/world/walker";
import { at, users } from "./identity";

/** 지금 세계를 걷고 있는 사람. 잠깐 쓰고 버리는 값이라 기록과 포인트에는 쓰지 않는다. */
export const plazaPresence = pgTable("plaza_presence", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  nickname: text().notNull(),
  look: text().array().notNull(),
  /** 광장이거나 건물 안의 방. 같은 곳에 있는 사람끼리만 보인다. */
  room: text().notNull().default("plaza"),
  trail: jsonb().$type<TrailPoint[]>().notNull(),
  /** 이 시각까지 소식이 없으면 나간 것으로 본다. */
  activeUntil: at("active_until").notNull(),
});

/** 하루에 받은 위치 요청 수. 무료 서버의 한도를 넘기 전에 스스로 느려지고 멈춘다. */
export const plazaUsage = pgTable("plaza_usage", { day: date().primaryKey(), requests: integer().notNull() });
