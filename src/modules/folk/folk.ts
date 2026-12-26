import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { folkBonds, folkErrands } from "@/db/schema";
import { kstDate } from "@/lib/time";
import { awardAchievements } from "@/modules/achievements/achievements";
import { applyPoints, getBalance, lockAccount } from "@/modules/points/ledger";
import { findResident, type GiftId } from "./catalog";
import { ERRAND_REWARD, errandsOf, fortuneOf, GIFT_PRICE, HEARTS, heartsForGift, type Errand } from "./rules";

export interface FolkStatus {
  today: string;
  /** 주민별 친밀도. 만난 적 없으면 없다. */
  hearts: Record<string, number>;
  /** 오늘 인사한 주민과 선물한 주민 */
  met: string[];
  gifted: string[];
  errands: Errand[];
  fortune: string;
}

export type FolkAction = { kind: "greet" | "accept" | "deliver"; resident: string } | { kind: "gift"; resident: string; gift: GiftId };
export interface FolkResult { status: FolkStatus; balance: number; /** 이번에 오른 친밀도 */ gained: number; reward: number; awards: { title: string; points: number; itemName: string | null }[] }

/** 화면에 그대로 보여 줄 수 있는 이유로 거절할 때 던진다. */
export class FolkError extends Error {}

export async function getFolk(db: Db, userId: string, now = new Date()): Promise<FolkStatus> {
  const today = kstDate(now);
  const bonds = await db.select().from(folkBonds).where(eq(folkBonds.userId, userId));
  const taken = await db.select().from(folkErrands).where(and(eq(folkErrands.userId, userId), eq(folkErrands.day, today)));
  return {
    today,
    hearts: Object.fromEntries(bonds.map((b) => [b.residentId, b.hearts])),
    met: bonds.filter((b) => b.metOn === today).map((b) => b.residentId),
    gifted: bonds.filter((b) => b.giftedOn === today).map((b) => b.residentId),
    // 맡은 뒤에 주민 목록이 바뀌어도 맡은 심부름은 그대로 끝낼 수 있다.
    errands: errandsOf(userId, today).map((e) => {
      const row = taken.find((t) => t.slot === e.slot);
      return row ? { slot: row.slot, giver: row.giver, receiver: row.receiver, parcel: row.parcel, status: row.transactionId === null ? "carrying" : "done" } : e;
    }),
    fortune: fortuneOf(userId, today),
  };
}

export async function visitResident(db: Db, userId: string, action: FolkAction, now = new Date()): Promise<FolkResult> {
  const resident = findResident(action.resident);
  if (!resident) throw new FolkError("그 주민을 찾을 수 없어요.");
  return db.transaction(async (tx) => {
    // 여러 창에서 동시에 눌러도 차례대로 처리한다.
    await lockAccount(tx, userId);
    const before = await getFolk(tx, userId, now), { today } = before;
    let gained = 0, reward = 0;
    const warm = async (residentId: string, hearts: number, more: { metOn?: string; giftedOn?: string } = {}, spent = 0) => {
      if (residentId === resident.id) gained += hearts;
      await tx.insert(folkBonds).values({ userId, residentId, hearts, spent, ...more })
        .onConflictDoUpdate({ target: [folkBonds.userId, folkBonds.residentId], set: { hearts: sql`${folkBonds.hearts} + ${hearts}`, spent: sql`${folkBonds.spent} + ${spent}`, ...more } });
    };

    if (action.kind === "greet") {
      if (!before.met.includes(resident.id)) await warm(resident.id, HEARTS.greet, { metOn: today });
    } else if (action.kind === "accept") {
      const errand = before.errands.find((e) => e.giver === resident.id && e.status === "open");
      if (!errand) throw new FolkError("지금은 맡길 심부름이 없어요.");
      const { slot, giver, receiver, parcel } = errand;
      await tx.insert(folkErrands).values({ userId, day: today, slot, giver, receiver, parcel, acceptedAt: now, reward: ERRAND_REWARD });
    } else if (action.kind === "deliver") {
      const errand = before.errands.find((e) => e.receiver === resident.id && e.status === "carrying");
      if (!errand) throw new FolkError("이 주민에게 전할 물건이 없어요.");
      const key = and(eq(folkErrands.userId, userId), eq(folkErrands.day, today), eq(folkErrands.slot, errand.slot));
      const [row] = await tx.select({ reward: folkErrands.reward }).from(folkErrands).where(key);
      reward = row!.reward;
      const { transaction } = await applyPoints(tx, { userId, amount: reward, reason: "errand", idempotencyKey: `errand:${userId}:${today}:${errand.slot}` });
      await tx.update(folkErrands).set({ transactionId: transaction.id }).where(key);
      await warm(errand.giver, HEARTS.errand);
      await warm(errand.receiver, HEARTS.errand);
    } else if (action.kind === "gift") {
      if (before.gifted.includes(resident.id)) throw new FolkError("선물은 하루에 한 번만 할 수 있어요.");
      await applyPoints(tx, { userId, amount: -GIFT_PRICE, reason: "gift", idempotencyKey: `gift:${userId}:${resident.id}:${today}` });
      await warm(resident.id, heartsForGift(resident, action.gift), { giftedOn: today }, GIFT_PRICE);
    }
    const awards = gained || reward ? await awardAchievements(tx, userId, now) : [];
    return { status: await getFolk(tx, userId, now), balance: await getBalance(tx, userId), gained, reward, awards };
  });
}
