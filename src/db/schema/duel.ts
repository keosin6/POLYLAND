import { bigint, bigserial, check, index, integer, jsonb, pgTable, smallint, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { at, users } from "./identity";

/** 1대1 대결 방. state에 판과 진행이 모두 들어 있고, step은 바뀔 때마다 커진다. until(ms)이 지나면 누군가 물을 때 정리한다. */
export const duels = pgTable(
  "duels",
  {
    id: uuid().primaryKey().defaultRandom(),
    gameId: text("game_id").notNull(),
    /** 한 사람이 거는 포인트. 0이면 걸지 않는 방이고, 방이 있는 동안 바뀌지 않는다. */
    stake: integer().notNull().default(0),
    phase: text().notNull().default("wait"),
    state: jsonb().notNull(),
    step: integer().notNull().default(0),
    until: bigint({ mode: "number" }).notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("duels_open").on(t.gameId, t.phase), check("duels_phase", sql`${t.phase} in ('wait', 'play', 'over')`), check("duels_stake", sql`${t.stake} >= 0`)],
);

/** 앉은 사람. 한 사람은 한 방에만, 한 자리에는 한 사람만 앉는다. */
export const duelSeats = pgTable(
  "duel_seats",
  {
    userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    duelId: uuid("duel_id").notNull().references(() => duels.id, { onDelete: "cascade" }),
    seat: smallint().notNull(),
    seenAt: at("seen_at").notNull().defaultNow(),
  },
  (t) => [unique("duel_seats_place").on(t.duelId, t.seat), check("duel_seats_seat", sql`${t.seat} in (0, 1)`)],
);

/** 끝난 대결. 방은 비면 지워지지만 전적은 남는다. */
export const duelResults = pgTable(
  "duel_results",
  {
    id: bigserial({ mode: "number" }).primaryKey(),
    gameId: text("game_id").notNull(),
    firstId: uuid("first_id").notNull().references(() => users.id),
    secondId: uuid("second_id").notNull().references(() => users.id),
    /** 비겼으면 null */
    winnerId: uuid("winner_id").references(() => users.id),
    reason: text().notNull(),
    moves: integer().notNull(),
    stake: integer().notNull().default(0),
    endedAt: at("ended_at").notNull().defaultNow(),
  },
  (t) => [
    index("duel_results_first").on(t.firstId), index("duel_results_second").on(t.secondId),
    check("duel_results_stake", sql`${t.stake} >= 0`),
    check("duel_results_two", sql`${t.firstId} <> ${t.secondId}`),
    check("duel_results_winner", sql`${t.winnerId} is null or ${t.winnerId} in (${t.firstId}, ${t.secondId})`),
  ],
);
