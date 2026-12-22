import { and, count, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { gameRuns, users } from "@/db/schema";
import { GAME_CATALOG, modesOf } from "@/games/catalog";
import { getUnlocked } from "@/modules/achievements/achievements";
import { getBoards, overallRanking, type BoardEntry, type OverallEntry } from "@/modules/ranking/ranking";
import { getEquippedItems } from "./profile";

const BOARD_ORDER = GAME_CATALOG.flatMap((g) => modesOf(g).map((m) => [g.id, m.id] as const));

export interface PublicProfile {
  userId: string;
  nickname: string;
  joinedAt: Date;
  items: string[];
  runs: number;
  bests: BoardEntry[];
  overall: OverallEntry | null;
  /** 달성한 업적. 최근에 달성한 것이 먼저다. */
  achievements: { title: string; unlockedAt: Date }[];
}

/** 다른 조직원에게도 보이는 정보만 담는다. 디스코드 정보와 포인트는 넣지 않는다. */
export async function getPublicProfile(db: Db, nickname: string): Promise<PublicProfile | null> {
  const [user] = await db.select().from(users).where(and(eq(sql`lower(${users.nickname})`, nickname.normalize("NFC").toLowerCase()), eq(users.status, "active")));
  if (!user) return null;
  const [items, boards, [total], unlocked] = await Promise.all([
    getEquippedItems(db, user.id),
    getBoards(db, "all"),
    db.select({ n: count() }).from(gameRuns).where(and(eq(gameRuns.userId, user.id), eq(gameRuns.status, "verified"))),
    getUnlocked(db, user.id),
  ]);
  return {
    userId: user.id, nickname: user.nickname!, joinedAt: user.createdAt, items, runs: total!.n,
    bests: BOARD_ORDER.flatMap(([gameId, mode]) => boards.find((b) => b.userId === user.id && b.gameId === gameId && b.mode === mode) ?? []),
    overall: overallRanking(boards).find((o) => o.userId === user.id) ?? null,
    achievements: unlocked,
  };
}
