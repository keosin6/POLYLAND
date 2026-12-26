import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, integer, jsonb, pgEnum, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { items, pointTransactions } from "./economy";
import { games } from "./games";
import { at, users } from "./identity";

export const missionPeriod = pgEnum("mission_period", ["daily", "weekly"]);

/** metric은 도메인 이벤트 이름(예: "run.verified"), filter는 그 이벤트의 조건. */
export const missions = pgTable(
  "missions",
  {
    id: text().primaryKey(),
    period: missionPeriod().notNull(),
    title: text().notNull(),
    metric: text().notNull(),
    filter: jsonb().notNull().default({}),
    target: integer().notNull(),
    rewardPoints: integer("reward_points").notNull(),
    active: boolean().notNull().default(true),
  },
  (t) => [check("missions_positive", sql`${t.target} > 0 and ${t.rewardPoints} > 0`)],
);

export const missionProgress = pgTable(
  "mission_progress",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    missionId: text("mission_id").notNull().references(() => missions.id, { onDelete: "restrict" }),
    /** 한국 시간 기준 "2027-01-04" 또는 "2027-W01". 초기화 작업 없이 새 행이 생긴다. */
    periodKey: text("period_key").notNull(),
    progress: integer().notNull().default(0),
    claimedAt: at("claimed_at"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.missionId, t.periodKey] }), check("mission_progress_not_negative", sql`${t.progress} >= 0`)],
);

export const achievements = pgTable(
  "achievements",
  {
    id: text().primaryKey(),
    /** null이면 플랫폼 공통 업적. */
    gameId: text("game_id").references(() => games.id, { onDelete: "restrict" }),
    title: text().notNull(),
    description: text().notNull(),
    metric: text().notNull(),
    filter: jsonb().notNull().default({}),
    target: integer().notNull(),
    rewardPoints: integer("reward_points").notNull().default(0),
    /** 특별 칭호는 slot이 "title"인 아이템으로 지급한다. */
    rewardItemId: text("reward_item_id").references(() => items.id, { onDelete: "restrict" }),
    hidden: boolean().notNull().default(false),
  },
  (t) => [check("achievements_positive", sql`${t.target} > 0 and ${t.rewardPoints} >= 0`)],
);

export const userAchievements = pgTable(
  "user_achievements",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    achievementId: text("achievement_id").notNull().references(() => achievements.id, { onDelete: "restrict" }),
    progress: integer().notNull().default(0),
    unlockedAt: at("unlocked_at"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.achievementId] }), check("user_achievements_not_negative", sql`${t.progress} >= 0`)],
);

/** 출석한 날. 한 사람에게 하루 한 행이고, 이어진 날 수와 받은 포인트를 함께 남긴다. */
export const attendance = pgTable(
  "attendance",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    /** 한국 시간 날짜 */
    day: date().notNull(),
    streak: integer().notNull(),
    reward: integer().notNull(),
    transactionId: bigint("transaction_id", { mode: "number" }).notNull().unique().references(() => pointTransactions.id, { onDelete: "restrict" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] }), check("attendance_positive", sql`${t.streak} > 0 and ${t.reward} > 0`)],
);
