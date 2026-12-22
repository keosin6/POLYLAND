import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { pointAccounts, pointTransactions } from "@/db/schema";

type PointReason = (typeof pointTransactions.$inferSelect)["reason"];

export interface PointChange {
  userId: string;
  /** 양수는 지급, 음수는 차감. */
  amount: number;
  reason: PointReason;
  /** 사건마다 고유한 키. 같은 키로 다시 호출하면 지급하지 않고 처음 결과를 돌려준다. */
  idempotencyKey: string;
}

export class InsufficientPointsError extends Error {
  constructor(readonly balance: number, readonly required: number) {
    super(`포인트가 부족합니다 (보유 ${balance}, 필요 ${required})`);
    this.name = "InsufficientPointsError";
  }
}

/** 포인트 계정을 잠근다. 같은 사용자의 포인트와 미션 처리는 이 잠금으로 차례대로 이루어진다. */
export async function lockAccount(tx: Db, userId: string) {
  await tx.insert(pointAccounts).values({ userId }).onConflictDoNothing();
  const [account] = await tx.select().from(pointAccounts).where(eq(pointAccounts.userId, userId)).for("update");
  if (!account) throw new Error("포인트 계정을 찾을 수 없습니다");
  return account;
}

/**
 * 포인트를 바꾸는 유일한 통로. 아이템 지급 등 다른 변경과 묶으려면 바깥 트랜잭션을 db로 넘긴다.
 * 계정 행을 먼저 잠그므로 한 사용자의 동시 요청은 차례대로 처리된다.
 */
export async function applyPoints(db: Db, change: PointChange) {
  const { userId, amount, reason, idempotencyKey } = change;
  if (!Number.isSafeInteger(amount) || amount === 0) throw new RangeError("amount는 0이 아닌 정수여야 합니다");

  return db.transaction(async (tx) => {
    const account = await lockAccount(tx, userId);
    const [previous] = await tx.select().from(pointTransactions).where(eq(pointTransactions.idempotencyKey, idempotencyKey));
    if (previous) {
      if (previous.userId !== userId || previous.amount !== amount || previous.reason !== reason) {
        throw new Error(`멱등 키가 다른 거래에 이미 쓰였습니다: ${idempotencyKey}`);
      }
      return { transaction: previous, duplicate: true };
    }

    const balanceAfter = account.balance + amount;
    if (balanceAfter < 0) throw new InsufficientPointsError(account.balance, -amount);

    await tx.update(pointAccounts).set({ balance: balanceAfter, updatedAt: sql`now()` }).where(eq(pointAccounts.userId, userId));
    const [transaction] = await tx.insert(pointTransactions).values({ userId, amount, balanceAfter, reason, idempotencyKey }).returning();
    return { transaction: transaction!, duplicate: false };
  });
}

export async function getBalance(db: Db, userId: string): Promise<number> {
  const [account] = await db.select({ balance: pointAccounts.balance }).from(pointAccounts).where(eq(pointAccounts.userId, userId));
  return account?.balance ?? 0;
}
