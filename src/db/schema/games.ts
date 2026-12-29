import { sql } from "drizzle-orm";
import { bigint, boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { at, users } from "./identity";

export const scoreOrder = pgEnum("score_order", ["desc", "asc"]);
/** failed는 정상적으로 끝났지만 기록이 없는 판(예: 지뢰를 밟음). */
export const runStatus = pgEnum("run_status", ["active", "verified", "rejected", "abandoned", "revoked", "failed"]);

/** src/games/catalog.ts를 시드로 동기화한 사본. enabled만 운영자가 DB에서 바꾼다. */
export const games = pgTable("games", {
  id: text().primaryKey(),
  title: text().notNull(),
  scoreOrder: scoreOrder("score_order").notNull(),
  enabled: boolean().notNull().default(true),
});

export const gameRuns = pgTable(
  "game_runs",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    gameId: text("game_id").notNull().references(() => games.id, { onDelete: "restrict" }),
    /** 난이도 등. 랭킹은 (게임, 모드)마다 따로 매긴다. */
    mode: text().notNull().default("default"),
    /** 규칙이 바뀌면 올린다. 옛 리플레이를 그 시점 규칙으로 해석하기 위한 값. */
    rulesetVersion: integer("ruleset_version").notNull(),
    seed: text().notNull(),
    status: runStatus().notNull().default("active"),
    score: bigint({ mode: "number" }),
    durationMs: integer("duration_ms"),
    /** 서버 권위 게임의 진행 상태 또는 리플레이 입력 기록. */
    evidence: jsonb(),
    rejectReason: text("reject_reason"),
    /** 이 판으로 실제 지급한 포인트. 원장의 run:<id> 거래와 같다. */
    reward: integer().notNull().default(0),
    /** reward 가운데 귀한 코디를 입어 덤으로 받은 몫. 게임의 하루 상한에는 넣지 않는다. */
    bonus: integer().notNull().default(0),
    startedAt: at("started_at").notNull().defaultNow(),
    expiresAt: at("expires_at").notNull(),
    endedAt: at("ended_at"),
  },
  (t) => [
    uniqueIndex("game_runs_one_active").on(t.userId, t.gameId).where(sql`${t.status} = 'active'`),
    index("game_runs_leaderboard").on(t.gameId, t.mode, t.endedAt, t.score).where(sql`${t.status} = 'verified'`),
    index("game_runs_recent").on(t.userId, t.startedAt.desc()),
    check("game_runs_verified_complete", sql`${t.status} <> 'verified' or (${t.score} is not null and ${t.endedAt} is not null and ${t.durationMs} is not null)`),
    check("game_runs_bonus_part", sql`${t.bonus} between 0 and ${t.reward}`),
    check("game_runs_reward_verified", sql`${t.reward} >= 0 and (${t.reward} = 0 or ${t.status} in ('verified', 'revoked'))`),
    check("game_runs_duration_positive", sql`${t.durationMs} >= 0`),
  ],
);

/** 개인 최고 기록. game_runs에서 언제든 다시 계산할 수 있는 파생 데이터. */
export const gameBests = pgTable(
  "game_bests",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    gameId: text("game_id").notNull().references(() => games.id, { onDelete: "restrict" }),
    mode: text().notNull().default("default"),
    runId: uuid("run_id").notNull().unique().references(() => gameRuns.id, { onDelete: "restrict" }),
    score: bigint({ mode: "number" }).notNull(),
    achievedAt: at("achieved_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.gameId, t.mode] }),
    index("game_bests_ranking").on(t.gameId, t.mode, t.score, t.achievedAt),
  ],
);
