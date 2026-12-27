import { and, asc, eq, gte, lt, or } from "drizzle-orm";
import type { Db } from "@/db";
import { gameRuns, missionProgress, missions } from "@/db/schema";
import { findGame, rewardFor } from "@/games/catalog";
import { kstDate, kstWeek, startOfKstDay, startOfKstWeek } from "@/lib/time";
import { applyPoints } from "@/modules/points/ledger";
import type { MissionPeriod } from "./catalog";

export interface CountedRun { gameId: string; mode: string; score: number; reward: number; endedAt: Date }

const METRICS: Readonly<Record<string, (runs: readonly CountedRun[]) => number>> = {
  runs: (runs) => runs.length,
  games: (runs) => new Set(runs.map((r) => r.gameId)).size,
  points: (runs) => runs.reduce((sum, r) => sum + r.reward, 0),
  days: (runs) => new Set(runs.map((r) => kstDate(r.endedAt))).size,
};

const PERIODS = {
  daily: { start: startOfKstDay, key: kstDate },
  weekly: { start: startOfKstWeek, key: kstWeek },
} as const;

/** 시작하자마자 끝낸 판으로 미션을 채우지 못하게, 하루 상한이 없었다면 보상을 받았을 기록만 센다. */
const counts = (run: CountedRun) => {
  const game = findGame(run.gameId);
  return !!game && rewardFor(game, run.mode, run.score) > 0;
};

/** 기간 안에 끝난, 미션에 세는 판 */
export async function getCountedRuns(db: Db, userId: string, from: Date, to?: Date): Promise<CountedRun[]> {
  const runs = await db
    .select({ gameId: gameRuns.gameId, mode: gameRuns.mode, score: gameRuns.score, reward: gameRuns.reward, endedAt: gameRuns.endedAt })
    .from(gameRuns)
    // 판은 6시간 안에 끝나므로 시작 시각으로 먼저 좁혀 색인을 쓴다.
    .where(and(eq(gameRuns.userId, userId), eq(gameRuns.status, "verified"), gte(gameRuns.startedAt, new Date(from.getTime() - 6 * 3_600_000)), gte(gameRuns.endedAt, from), to && lt(gameRuns.endedAt, to)));
  return (runs as CountedRun[]).filter(counts);
}

export interface MissionStatus { id: string; period: MissionPeriod; title: string; target: number; rewardPoints: number; progress: number; done: boolean }

/**
 * 진행도는 저장하지 않고 기록에서 계산한다. 그래서 기록을 취소하면 진행도도 함께 줄고, 초기화 작업이 필요 없다.
 * mission_progress에는 보상을 지급한 미션만 남는다.
 */
export async function getMissions(db: Db, userId: string, now = new Date()): Promise<MissionStatus[]> {
  const weekStart = startOfKstWeek(now);
  const [defined, counted, claimed] = [
    await db.select().from(missions).where(eq(missions.active, true)).orderBy(asc(missions.period), asc(missions.rewardPoints), asc(missions.id)),
    await getCountedRuns(db, userId, weekStart),
    await db
      .select({ id: missionProgress.missionId, periodKey: missionProgress.periodKey })
      .from(missionProgress)
      .where(and(eq(missionProgress.userId, userId), or(...Object.values(PERIODS).map((p) => eq(missionProgress.periodKey, p.key(now)))))),
  ];
  return defined.flatMap((m) => {
    const metric = METRICS[m.metric];
    if (!metric) return [];
    const { start, key } = PERIODS[m.period], from = start(now), periodKey = key(now);
    const gameId = (m.filter as { gameId?: string }).gameId;
    const progress = metric(counted.filter((r) => r.endedAt >= from && (!gameId || r.gameId === gameId)));
    const done = claimed.some((c) => c.id === m.id && c.periodKey === periodKey);
    return [{ id: m.id, period: m.period, title: m.title, target: m.target, rewardPoints: m.rewardPoints, progress: done ? m.target : Math.min(progress, m.target), done }];
  });
}

/** 방금 채운 미션의 보상을 지급한다. 기록을 저장하는 트랜잭션에서, 포인트 계정을 잠근 뒤에 부른다. */
export async function awardMissions(tx: Db, userId: string, now: Date): Promise<{ title: string; reward: number }[]> {
  const complete = (await getMissions(tx, userId, now)).filter((m) => !m.done && m.progress >= m.target);
  for (const m of complete) {
    const periodKey = PERIODS[m.period].key(now);
    await tx.insert(missionProgress).values({ userId, missionId: m.id, periodKey, progress: m.target, claimedAt: now });
    await applyPoints(tx, { userId, amount: m.rewardPoints, reason: "mission_reward", idempotencyKey: `mission:${userId}:${m.id}:${periodKey}` });
  }
  return complete.map((m) => ({ title: m.title, reward: m.rewardPoints }));
}
