import { and, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { eventRewards } from "@/db/schema";
import { applyPoints, lockAccount } from "@/modules/points/ledger";

/** 처음 들어온 회원에게 주는 선물. 이벤트 일정과 상관없이 언제든 한 번 받는다. 이벤트 보상과 같은 표에 남기고, 공개 전 초기화를 하면 다시 받을 수 있다. */
export const WELCOME_POINTS = 2000;
export const WELCOME_ID = "welcome";
const MISSION = "first-visit";
const mine = (userId: string) => and(eq(eventRewards.userId, userId), eq(eventRewards.eventId, WELCOME_ID), eq(eventRewards.missionId, MISSION));

export const hasWelcomeGift = async (db: Db, userId: string) => (await db.select({ id: eventRewards.userId }).from(eventRewards).where(mine(userId))).length > 0;

/** 여러 번 불러도 한 번만 준다. 이번에 주었으면 true */
export async function claimWelcomeGift(db: Db, userId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    // 같은 사람이 동시에 누르면 차례로 처리한다.
    await lockAccount(tx, userId);
    if (await hasWelcomeGift(tx, userId)) return false;
    const { transaction } = await applyPoints(tx, { userId, amount: WELCOME_POINTS, reason: "event", idempotencyKey: `event:${userId}:${WELCOME_ID}:${MISSION}` });
    await tx.insert(eventRewards).values({ userId, eventId: WELCOME_ID, missionId: MISSION, points: WELCOME_POINTS, transactionId: transaction.id });
    return true;
  });
}
