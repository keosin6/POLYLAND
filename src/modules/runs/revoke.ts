import { and, asc, desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { auditLogs, gameBests, gameRuns, games } from "@/db/schema";
import { withdrawAchievements } from "@/modules/achievements/achievements";
import { applyPoints, lockAccount } from "@/modules/points/ledger";

/**
 * 부정 기록을 취소한다. 최고 기록을 남은 판에서 다시 고르고, 그 판으로 준 포인트를 회수한다.
 * 이미 써 버린 포인트는 가진 만큼만 회수하고 모자란 양을 감사 기록에 남긴다. 조건에 맞지 않게 된 업적과 그 아이템은 거두고, 미션과 업적으로 준 포인트는 회수하지 않는다.
 */
export async function revokeRun(db: Db, runId: string, { actorId, reason }: { actorId: string | null; reason: string }) {
  return db.transaction(async (tx) => {
    // 잠그는 순서는 기록 저장과 같다: 판, 포인트 계정.
    const [run] = await tx.select().from(gameRuns).where(eq(gameRuns.id, runId)).for("update");
    if (!run || run.status !== "verified") throw new Error("취소할 수 있는 기록이 아닙니다");
    const { balance } = await lockAccount(tx, run.userId);
    await tx.update(gameRuns).set({ status: "revoked", rejectReason: reason }).where(eq(gameRuns.id, runId));

    const removed = await tx.delete(gameBests).where(eq(gameBests.runId, runId)).returning({ runId: gameBests.runId });
    if (removed.length) {
      const [game] = await tx.select({ order: games.scoreOrder }).from(games).where(eq(games.id, run.gameId));
      const [next] = await tx
        .select()
        .from(gameRuns)
        .where(and(eq(gameRuns.userId, run.userId), eq(gameRuns.gameId, run.gameId), eq(gameRuns.mode, run.mode), eq(gameRuns.status, "verified")))
        .orderBy(game!.order === "desc" ? desc(gameRuns.score) : asc(gameRuns.score), asc(gameRuns.endedAt))
        .limit(1);
      if (next) await tx.insert(gameBests).values({ userId: run.userId, gameId: run.gameId, mode: run.mode, runId: next.id, score: next.score!, achievedAt: next.endedAt! });
    }

    const lost = await withdrawAchievements(tx, run.userId);
    const collected = Math.min(run.reward, balance);
    const [log] = await tx
      .insert(auditLogs)
      .values({ actorId, action: "run.revoke", targetType: "game_run", targetId: runId, detail: { reason, reward: run.reward, collected, achievements: lost } })
      .returning({ id: auditLogs.id });
    if (collected) await applyPoints(tx, { userId: run.userId, amount: -collected, reason: "admin_adjust", idempotencyKey: `admin:${log!.id}` });
    return { reward: run.reward, collected, wasBest: removed.length > 0, lostAchievements: lost };
  });
}
