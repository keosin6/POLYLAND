import { eq, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { avatarEquips, users } from "@/db/schema";
import { queryRows } from "@/db/rows";
import { findGame, GAME_CATALOG, modesOf } from "@/games/catalog";
import { startOfKstMonth, startOfKstWeek } from "@/lib/time";
import { colorEntries } from "@/modules/avatar/catalog";

export type RankingPeriod = "all" | "month" | "week";
const STARTS: Record<RankingPeriod, (now: Date) => Date | null> = { all: () => null, month: startOfKstMonth, week: startOfKstWeek };

export interface BoardEntry { userId: string; nickname: string; gameId: string; mode: string; score: number; achievedAt: number; rank: number }

/**
 * 게임과 난이도마다 매긴 순위. 동점이면 먼저 달성한 사람이 위다. 활동 중인 회원만 나온다.
 * 전체 기간은 최고 기록 표에서, 주간과 월간은 그 기간에 끝난 판에서 고른다.
 */
export async function getBoards(db: Db, period: RankingPeriod, { gameId, now = new Date() }: { gameId?: string; now?: Date } = {}): Promise<BoardEntry[]> {
  const live = GAME_CATALOG.filter((g) => g.status === "live" && (!gameId || g.id === gameId)).map((g) => g.id);
  if (!live.length) return [];
  const ids = sql.join(live.map((id) => sql`${id}`), sql`, `);
  const start = STARTS[period](now);
  // 작을수록 좋은 순서로 통일한 정렬 값
  const order = sql`case when g.score_order = 'desc' then -s.score else s.score end`;
  const source = start
    ? sql`select distinct on (s.user_id, s.game_id, s.mode) s.user_id, s.game_id, s.mode, s.score, s.ended_at as achieved_at, ${order} as ord
          from game_runs s join games g on g.id = s.game_id
          where s.status = 'verified' and s.ended_at >= ${start.toISOString()}::timestamptz and s.game_id in (${ids})
          order by s.user_id, s.game_id, s.mode, ord, s.ended_at`
    : sql`select s.user_id, s.game_id, s.mode, s.score, s.achieved_at, ${order} as ord
          from game_bests s join games g on g.id = s.game_id where s.game_id in (${ids})`;
  return queryRows<BoardEntry>(db, sql`
    with entries as (${source})
    select e.user_id as "userId", u.nickname, e.game_id as "gameId", e.mode, e.score::float8 as score,
           (extract(epoch from e.achieved_at) * 1000)::float8 as "achievedAt",
           (row_number() over (partition by e.game_id, e.mode order by e.ord, e.achieved_at, e.user_id))::int as rank
    from entries e join users u on u.id = e.user_id and u.status = 'active'
    order by e.game_id, e.mode, rank`);
}

const TOP = [100, 90, 82, 75, 70] as const;
/** 순위 하나가 주는 점수. 6위부터 2점씩 줄고, 기록을 남기면 최소 10점이다. */
export const placementPoints = (rank: number): number => TOP[rank - 1] ?? Math.max(10, 70 - 2 * (rank - 5));

export interface OverallEntry { userId: string; nickname: string; points: number; games: number; rank: number }

/**
 * 종합 순위. 게임마다 가장 점수가 높은 난이도 하나만 더하므로, 난이도가 많은 게임이 유리하지 않다.
 * 동점이면 더 많은 게임을 한 사람, 그래도 같으면 마지막 기록이 먼저인 사람이 위다.
 */
export function overallRanking(boards: readonly BoardEntry[]): OverallEntry[] {
  const people = new Map<string, { nickname: string; last: number; games: Map<string, number> }>();
  for (const e of boards) {
    const game = findGame(e.gameId);
    const weight = game && modesOf(game).find((m) => m.id === e.mode)?.weight;
    const points = Math.round(placementPoints(e.rank) * (weight ?? 1));
    const person = people.get(e.userId) ?? { nickname: e.nickname, last: 0, games: new Map<string, number>() };
    person.games.set(e.gameId, Math.max(points, person.games.get(e.gameId) ?? 0));
    person.last = Math.max(person.last, e.achievedAt);
    people.set(e.userId, person);
  }
  return [...people]
    .map(([userId, p]) => ({ userId, nickname: p.nickname, last: p.last, games: p.games.size, points: [...p.games.values()].reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.points - a.points || b.games - a.games || a.last - b.last || (a.userId < b.userId ? -1 : 1))
    .map(({ userId, nickname, points, games }, i) => ({ userId, nickname, points, games, rank: i + 1 }));
}

/** 여러 회원의 모습을 한 번에 가져온다. */
export async function getLooks(db: Db, userIds: readonly string[]): Promise<Record<string, string[]>> {
  if (!userIds.length) return {};
  const rows = await db.select({ userId: avatarEquips.userId, itemId: avatarEquips.itemId, hairColor: users.hairColor, outfitMain: users.outfitMain, outfitSub: users.outfitSub }).from(avatarEquips).innerJoin(users, eq(users.id, avatarEquips.userId)).where(inArray(avatarEquips.userId, [...userIds]));
  const looks: Record<string, string[]> = {};
  for (const r of rows) (looks[r.userId] ??= colorEntries(r)).push(r.itemId);
  return looks;
}
