import { randomInt } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import { boxOpens, userItems } from "@/db/schema";
import { awardAchievements, type AchievementAward } from "@/modules/achievements/achievements";
import { boxOdds, BOXES, findBox, pick, type Odds } from "@/modules/avatar/boxes";
import { applyPoints, InsufficientPointsError, lockAccount } from "@/modules/points/ledger";

export type OpenBoxResult = { ok: true; itemId: string; achievements: AchievementAward[] } | { ok: false; message: string };
export interface BoxStatus { id: string; price: number; total: number; odds: Odds[] }

async function ownedOf(db: Db, userId: string, ids: readonly string[]) {
  const rows = await db.select({ id: userItems.itemId }).from(userItems).where(and(eq(userItems.userId, userId), inArray(userItems.itemId, [...ids])));
  return new Set(rows.map((r) => r.id));
}

/** 상자마다 이 회원에게 아직 나올 수 있는 아이템과 확률. */
export async function getBoxes(db: Db, userId: string): Promise<BoxStatus[]> {
  const owned = await ownedOf(db, userId, BOXES.flatMap((b) => b.items));
  return BOXES.map((box) => ({ id: box.id, price: box.price, total: box.items.length, odds: boxOdds(box, owned) }));
}

const SPAN = 2 ** 47;
const secureRoll = () => randomInt(SPAN) / SPAN;

/**
 * 상자를 연다. 차감, 추첨, 지급, 내역이 한 트랜잭션에서 함께 이루어진다.
 * 먼저 포인트 계정을 잠그므로 한 회원이 동시에 열어도 차례대로 처리되고, 같은 아이템이 두 번 나오지 않는다.
 */
export async function openBox(db: Db, userId: string, boxId: string, requestId: string, shownPrice: number, roll = secureRoll, now = new Date()): Promise<OpenBoxResult> {
  const box = findBox(boxId);
  if (!box) return { ok: false, message: "없는 상자예요. 화면을 새로 고쳐 주세요." };
  try {
    return await db.transaction(async (tx) => {
      await lockAccount(tx, userId);
      const [previous] = await tx.select().from(boxOpens).where(eq(boxOpens.id, requestId));
      if (previous) return previous.userId === userId && previous.boxId === boxId ? { ok: true, itemId: previous.itemId, achievements: [] } : { ok: false, message: "상자를 열지 못했어요. 다시 눌러 주세요." };
      if (box.price !== shownPrice) return { ok: false, message: `가격이 ${box.price.toLocaleString("ko-KR")}포인트로 바뀌었어요. 다시 확인해 주세요.` };
      const odds = boxOdds(box, await ownedOf(tx, userId, box.items));
      if (!odds.length) return { ok: false, message: "이 상자의 아이템을 모두 모았어요." };

      const { transaction } = await applyPoints(tx, { userId, amount: -box.price, reason: "box", idempotencyKey: `box:${requestId}` });
      const itemId = pick(odds, roll());
      await tx.insert(userItems).values({ userId, itemId, source: "box" });
      await tx.insert(boxOpens).values({ id: requestId, userId, boxId, itemId, price: box.price, transactionId: transaction.id });
      return { ok: true, itemId, achievements: await awardAchievements(tx, userId, now) };
    });
  } catch (error) {
    if (error instanceof InsufficientPointsError) return { ok: false, message: `포인트가 ${(error.required - error.balance).toLocaleString("ko-KR")} 부족해요. 게임을 하면 모을 수 있어요.` };
    throw error;
  }
}
