import { randomUUID } from "node:crypto";
import { and, asc, eq, gt, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { items, purchases, userItems } from "@/db/schema";
import { awardAchievements, type AchievementAward } from "@/modules/achievements/achievements";
import { applyPoints, getBalance, InsufficientPointsError } from "@/modules/points/ledger";

export type PurchaseResult = { ok: true; balance: number; achievements: AchievementAward[] } | { ok: false; message: string };

export interface ShopItem {
  id: string;
  price: number;
  owned: boolean;
  /** null이면 수량 제한이 없다. */
  left: number | null;
  saleEndsAt: Date | null;
}

/** 지금 팔고 있는 아이템. 품절된 한정 아이템도 품절로 보여 준다. */
export async function getShopItems(db: Db, userId: string, now = new Date()): Promise<ShopItem[]> {
  const rows = await db
    .select({ id: items.id, price: items.price, limit: items.stockLimit, sold: items.stockSold, saleEndsAt: items.saleEndsAt, owner: userItems.userId })
    .from(items)
    .leftJoin(userItems, and(eq(userItems.itemId, items.id), eq(userItems.userId, userId)))
    .where(and(isNotNull(items.price), or(isNull(items.saleStartsAt), lte(items.saleStartsAt, now)), or(isNull(items.saleEndsAt), gt(items.saleEndsAt, now))))
    .orderBy(asc(items.price), asc(items.id));
  return rows.map((r) => ({ id: r.id, price: r.price!, owned: r.owner !== null, left: r.limit === null ? null : r.limit - r.sold, saleEndsAt: r.saleEndsAt }));
}

class Refusal extends Error {}

/**
 * 아이템을 산다. 차감, 지급, 내역, 판매 수량이 한 트랜잭션에서 함께 바뀐다.
 * shownPrice는 사용자가 화면에서 본 가격이다. 그 사이 가격이 바뀌었으면 사지 않는다.
 */
export async function purchaseItem(db: Db, userId: string, itemId: string, shownPrice: number, now = new Date()): Promise<PurchaseResult> {
  try {
    return await db.transaction(async (tx) => {
      // 잠그는 순서는 언제나 아이템, 포인트 계정이다.
      const [item] = await tx.select().from(items).where(eq(items.id, itemId)).for("no key update");
      if (!item || item.price === null) throw new Refusal("팔지 않는 아이템이에요.");
      const [owned] = await tx.select({ id: userItems.itemId }).from(userItems).where(and(eq(userItems.userId, userId), eq(userItems.itemId, itemId)));
      if (owned) throw new Refusal("이미 가지고 있는 아이템이에요. 의상실에서 입을 수 있어요.");
      if ((item.saleStartsAt && item.saleStartsAt > now) || (item.saleEndsAt && item.saleEndsAt <= now)) throw new Refusal("지금은 파는 기간이 아니에요.");
      if (item.stockLimit !== null && item.stockSold >= item.stockLimit) throw new Refusal("준비한 수량이 모두 팔렸어요.");
      if (item.price !== shownPrice) throw new Refusal(`가격이 ${item.price.toLocaleString("ko-KR")}포인트로 바뀌었어요. 다시 확인해 주세요.`);

      const id = randomUUID();
      const { transaction } = await applyPoints(tx, { userId, amount: -item.price, reason: "purchase", idempotencyKey: `purchase:${id}` });
      await tx.insert(userItems).values({ userId, itemId, source: "purchase" });
      await tx.insert(purchases).values({ id, userId, itemId, price: item.price, transactionId: transaction.id });
      await tx.update(items).set({ stockSold: sql`${items.stockSold} + 1` }).where(eq(items.id, itemId));
      const achievements = await awardAchievements(tx, userId, now);
      return { ok: true, balance: await getBalance(tx, userId), achievements };
    });
  } catch (error) {
    if (error instanceof Refusal) return { ok: false, message: error.message };
    if (error instanceof InsufficientPointsError) {
      return { ok: false, message: `포인트가 ${(error.required - error.balance).toLocaleString("ko-KR")} 부족해요. 게임을 하면 모을 수 있어요.` };
    }
    throw error;
  }
}
