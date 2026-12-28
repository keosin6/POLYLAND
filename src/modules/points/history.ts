import { and, desc, eq, lt, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { achievements, boxOpens, casinoRounds, gameRuns, items, missions, pointGrants, pointTransactions, purchases } from "@/db/schema";

export interface PointEntry {
  id: number;
  amount: number;
  balanceAfter: number;
  reason: (typeof pointTransactions.$inferSelect)["reason"];
  createdAt: Date;
  gameId: string | null;
  itemName: string | null;
  missionTitle: string | null;
  achievementTitle: string | null;
  casinoGame: string | null;
  eventId: string | null;
  /** 운영실에서 포인트와 함께 보낸 말. */
  grantMessage: string | null;
}

/** 최근 거래부터. before에 마지막 id를 넘기면 그 앞의 거래를 돌려준다. */
export function getPointHistory(db: Db, userId: string, limit: number, before?: number): Promise<PointEntry[]> {
  return db
    .select({
      id: pointTransactions.id, amount: pointTransactions.amount, balanceAfter: pointTransactions.balanceAfter,
      reason: pointTransactions.reason, createdAt: pointTransactions.createdAt, gameId: gameRuns.gameId, itemName: items.name, missionTitle: missions.title, achievementTitle: achievements.title, casinoGame: casinoRounds.game, grantMessage: pointGrants.message,
      eventId: sql<string | null>`case when ${pointTransactions.reason} = 'event' then split_part(${pointTransactions.idempotencyKey}, ':', 3) end`,
    })
    .from(pointTransactions)
    .leftJoin(purchases, eq(purchases.transactionId, pointTransactions.id))
    .leftJoin(boxOpens, eq(boxOpens.transactionId, pointTransactions.id))
    .leftJoin(items, eq(items.id, sql`coalesce(${purchases.itemId}, ${boxOpens.itemId})`))
    // 멱등 키 규칙이 run:<판 id>이다. 조건을 case로 묶어 다른 키를 uuid로 바꾸지 않게 한다.
    .leftJoin(gameRuns, sql`${gameRuns.id} = case when ${pointTransactions.reason} = 'game_reward' and ${pointTransactions.idempotencyKey} ~ '^run:[0-9a-f-]{36}$' then substr(${pointTransactions.idempotencyKey}, 5)::uuid end`)
    .leftJoin(missions, sql`${pointTransactions.reason} = 'mission_reward' and ${missions.id} = split_part(${pointTransactions.idempotencyKey}, ':', 3)`)
    .leftJoin(achievements, sql`${pointTransactions.reason} = 'achievement_reward' and ${achievements.id} = split_part(${pointTransactions.idempotencyKey}, ':', 3)`)
    .leftJoin(casinoRounds, sql`${casinoRounds.id} = case when ${pointTransactions.reason} in ('bet', 'payout') then split_part(${pointTransactions.idempotencyKey}, ':', 2)::uuid end`)
    .leftJoin(pointGrants, sql`${pointGrants.id} = case when ${pointTransactions.reason} = 'admin_adjust' and ${pointTransactions.idempotencyKey} like 'grant:%' then split_part(${pointTransactions.idempotencyKey}, ':', 2)::uuid end`)
    .where(and(eq(pointTransactions.userId, userId), before === undefined ? undefined : lt(pointTransactions.id, before)))
    .orderBy(desc(pointTransactions.id))
    .limit(limit);
}
