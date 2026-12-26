import { and, asc, count, desc, eq, gte, inArray, isNotNull, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db";
import { achievements, folkBonds, folkErrands, gameBests, gameRuns, items, missionProgress, pointTransactions, userAchievements, userItems, users } from "@/db/schema";
import { queryRows } from "@/db/rows";
import { GAME_CATALOG } from "@/games/catalog";
import { FRIEND_HEARTS } from "@/modules/folk/rules";
import { applyPoints } from "@/modules/points/ledger";
import type { AchievementFilter } from "./catalog";

interface Stats {
  runsByGame: Map<string, number>;
  days: number;
  missions: number;
  items: number;
  errands: number;
  friends: number;
  bests: { gameId: string; mode: string; score: number }[];
}

/** 미션과 같은 기준: 하루 상한이 없었다면 보상을 받았을 기록만 센다. 시작하자마자 끝낸 판을 거른다. */
function rewardable(): SQL {
  const rules = GAME_CATALOG.flatMap((g) => Object.entries(g.reward?.tiers ?? {}).map(([mode, tiers]) => {
    const bound = tiers.at(-1)![0];
    const enough = bound === null ? sql`true` : g.scoreOrder === "desc" ? sql`${gameRuns.score} >= ${bound}` : sql`${gameRuns.score} <= ${bound}`;
    return sql`(${gameRuns.gameId} = ${g.id} and ${gameRuns.mode} = ${mode} and ${enough})`;
  }));
  return sql`(${sql.join(rules, sql` or `)})`;
}

async function getStats(db: Db, userId: string): Promise<Stats> {
  const counted = and(eq(gameRuns.userId, userId), eq(gameRuns.status, "verified"), rewardable());
  const byGame = await db.select({ gameId: gameRuns.gameId, n: count() }).from(gameRuns).where(counted).groupBy(gameRuns.gameId);
  const [days] = await db.select({ n: sql<number>`count(distinct (${gameRuns.endedAt} at time zone 'Asia/Seoul')::date)::int` }).from(gameRuns).where(counted);
  const [missions] = await db.select({ n: count() }).from(missionProgress).where(eq(missionProgress.userId, userId));
  const [bought] = await db.select({ n: count() }).from(userItems).where(and(eq(userItems.userId, userId), inArray(userItems.source, ["purchase", "box"])));
  const [errands] = await db.select({ n: count() }).from(folkErrands).where(and(eq(folkErrands.userId, userId), isNotNull(folkErrands.transactionId)));
  const [friends] = await db.select({ n: count() }).from(folkBonds).where(and(eq(folkBonds.userId, userId), gte(folkBonds.hearts, FRIEND_HEARTS)));
  const bests = await db.select({ gameId: gameBests.gameId, mode: gameBests.mode, score: gameBests.score }).from(gameBests).where(eq(gameBests.userId, userId));
  return { runsByGame: new Map(byGame.map((r) => [r.gameId, r.n])), days: days!.n, missions: missions!.n, items: bought!.n, errands: errands!.n, friends: friends!.n, bests };
}

const METRICS: Readonly<Record<string, (s: Stats, f: AchievementFilter) => number>> = {
  runs: (s, f) => (f.gameId ? (s.runsByGame.get(f.gameId) ?? 0) : [...s.runsByGame.values()].reduce((a, b) => a + b, 0)),
  games: (s) => s.runsByGame.size,
  days: (s) => s.days,
  missions: (s) => s.missions,
  items: (s) => s.items,
  errands: (s) => s.errands,
  friends: (s) => s.friends,
  score: (s, f) => s.bests.find((b) => b.gameId === f.gameId && b.mode === f.mode)?.score ?? 0,
  within: (s, f) => Number(s.bests.some((b) => b.gameId === f.gameId && b.mode === f.mode && b.score <= (f.within ?? Infinity))),
};

export interface AchievementStatus {
  id: string;
  gameId: string | null;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardPoints: number;
  reward: { id: string; name: string } | null;
  hidden: boolean;
  unlockedAt: Date | null;
}

/** 진행도는 저장하지 않고 계산한다. user_achievements에는 달성한 업적만 남는다. */
export async function getAchievements(db: Db, userId: string): Promise<AchievementStatus[]> {
  const rows = await db
    .select({ a: achievements, itemName: items.name, unlockedAt: userAchievements.unlockedAt })
    .from(achievements)
    .leftJoin(items, eq(items.id, achievements.rewardItemId))
    .leftJoin(userAchievements, and(eq(userAchievements.achievementId, achievements.id), eq(userAchievements.userId, userId)))
    .orderBy(asc(achievements.id));
  const stats = await getStats(db, userId);
  return rows.flatMap(({ a, itemName, unlockedAt }) => {
    const metric = METRICS[a.metric];
    if (!metric) return [];
    return [{
      id: a.id, gameId: a.gameId, title: a.title, description: a.description, target: a.target, rewardPoints: a.rewardPoints, hidden: a.hidden, unlockedAt,
      progress: Math.min(a.target, metric(stats, a.filter as AchievementFilter)), reward: a.rewardItemId ? { id: a.rewardItemId, name: itemName! } : null,
    }];
  });
}

export const getUnlocked = (db: Db, userId: string) =>
  db
    .select({ title: achievements.title, unlockedAt: sql<Date>`${userAchievements.unlockedAt}`.mapWith(userAchievements.unlockedAt) })
    .from(userAchievements)
    .innerJoin(achievements, eq(achievements.id, userAchievements.achievementId))
    .where(and(eq(userAchievements.userId, userId), isNotNull(userAchievements.unlockedAt)))
    .orderBy(desc(userAchievements.unlockedAt), desc(achievements.rewardPoints));

export interface AchievementAward { title: string; points: number; itemName: string | null }

/** 방금 채운 업적을 지급한다. 기록이나 구매를 저장하는 트랜잭션에서, 포인트 계정을 잠근 뒤에 부른다. */
export async function awardAchievements(tx: Db, userId: string, now: Date): Promise<AchievementAward[]> {
  const complete = (await getAchievements(tx, userId)).filter((a) => !a.unlockedAt && a.progress >= a.target);
  const awards: AchievementAward[] = [];
  for (const a of complete) {
    await tx.insert(userAchievements).values({ userId, achievementId: a.id, progress: a.target, unlockedAt: now });
    if (a.reward) await tx.insert(userItems).values({ userId, itemId: a.reward.id, source: "achievement", acquiredAt: now }).onConflictDoNothing();
    // 기록 취소로 잃었다가 다시 달성한 업적은 포인트를 또 주지 않는다. 그 사이 보상액이 바뀌었을 수도 있어 먼저 찾아본다.
    const idempotencyKey = `achievement:${userId}:${a.id}`;
    const [paid] = await tx.select({ id: pointTransactions.id }).from(pointTransactions).where(eq(pointTransactions.idempotencyKey, idempotencyKey));
    const points = paid ? 0 : a.rewardPoints;
    if (points) await applyPoints(tx, { userId, amount: points, reason: "achievement_reward", idempotencyKey });
    awards.push({ title: a.title, points, itemName: a.reward?.name ?? null });
  }
  return awards;
}

/** 기록을 취소한 뒤 더는 조건에 맞지 않는 업적과 그 보상 아이템을 거둔다. 포인트는 남긴다. */
export async function withdrawAchievements(tx: Db, userId: string): Promise<string[]> {
  const unmet = (await getAchievements(tx, userId)).filter((a) => a.unlockedAt && a.progress < a.target);
  if (!unmet.length) return [];
  await tx.delete(userAchievements).where(and(eq(userAchievements.userId, userId), inArray(userAchievements.achievementId, unmet.map((a) => a.id))));
  const rewards = unmet.flatMap((a) => (a.reward ? [a.reward.id] : []));
  if (rewards.length) await tx.delete(userItems).where(and(eq(userItems.userId, userId), eq(userItems.source, "achievement"), inArray(userItems.itemId, rewards)));
  return unmet.map((a) => a.title);
}

export interface AchievementRank { userId: string; nickname: string; count: number; rank: number }

/** 달성한 업적이 많은 순. 같으면 먼저 그 수에 이른 사람이 위다. */
export const getAchievementRanking = (db: Db): Promise<AchievementRank[]> =>
  queryRows<AchievementRank>(db, sql`
    select u.id as "userId", u.nickname, count(*)::int as count,
           (row_number() over (order by count(*) desc, max(a.unlocked_at), u.id))::int as rank
    from ${userAchievements} a join ${users} u on u.id = a.user_id and u.status = 'active'
    where a.unlocked_at is not null group by u.id, u.nickname order by rank`);
