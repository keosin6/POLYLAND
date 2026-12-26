import { createHash, randomInt } from "node:crypto";
import { and, desc, eq, gte, isNull, lt, or } from "drizzle-orm";
import type { Db } from "@/db";
import { casinoRaids } from "@/db/schema";
import { startOfKstDay } from "@/lib/time";
import { applyPoints, getBalance, lockAccount } from "@/modules/points/ledger";
import { CasinoError } from "./bank";
import { fineFor, RAID_CHANCE, RAID_GRACE_MS, RAID_MS, RAID_REST_MS, raidKeys, readPresses, type RaidKey } from "./raid";

type Raid = typeof casinoRaids.$inferSelect;
export interface RaidView { id: string; status: Raid["status"]; keys: RaidKey[]; /** 누를 수 있는 남은 시간 */ leftMs: number; /** 잡히면 낼 벌금, 끝났으면 낸 벌금 */ fine: number }

const LATE = RAID_MS + RAID_GRACE_MS;
const active = (userId: string) => and(eq(casinoRaids.userId, userId), isNull(casinoRaids.endedAt));

async function view(db: Db, raid: Raid, now: Date): Promise<RaidView> {
  return {
    id: raid.id, status: raid.status, keys: raid.status === "called" ? [] : (raid.keys as RaidKey[]),
    leftMs: raid.startedAt ? Math.max(0, Math.min(RAID_MS, raid.startedAt.getTime() + RAID_MS - now.getTime())) : RAID_MS,
    fine: raid.endedAt ? raid.fine : fineFor(await getBalance(db, raid.userId)),
  };
}

/** 판마다 한 번만 정해지도록 판의 번호로 뽑는다. 같은 결과를 다시 물어도 확률이 늘지 않는다. */
export const isRaided = (roundId: string) => createHash("sha256").update(`raid:${roundId}`).digest().readUInt32BE(0) % 100 < RAID_CHANCE;

/** 포인트를 건 판이 끝난 뒤 부른다. 오늘 이미 잡혔거나 조금 전에 다녀갔으면 오지 않는다. */
export async function callRaid(db: Db, userId: string, roundId: string, now = new Date(), raided = isRaided): Promise<RaidView | null> {
  if (!raided(roundId)) return null;
  const [last] = await db.select({ id: casinoRaids.id }).from(casinoRaids).where(and(eq(casinoRaids.userId, userId), or(
    gte(casinoRaids.createdAt, new Date(now.getTime() - RAID_REST_MS)),
    and(eq(casinoRaids.status, "caught"), gte(casinoRaids.createdAt, startOfKstDay(now))),
    isNull(casinoRaids.endedAt),
  ))).limit(1);
  if (last) return null;
  const [raid] = await db.insert(casinoRaids).values({ userId, roundId, keys: raidKeys((max) => randomInt(max)), createdAt: now }).onConflictDoNothing().returning();
  return raid ? view(db, raid, now) : null;
}

async function finish(tx: Db, raid: Raid, pressed: readonly RaidKey[], now: Date): Promise<Raid> {
  const late = now.getTime() - raid.startedAt!.getTime() > LATE, escaped = !late && readPresses(raid.keys as RaidKey[], pressed).escaped;
  const fine = escaped ? 0 : fineFor((await lockAccount(tx, raid.userId)).balance);
  if (fine) await applyPoints(tx, { userId: raid.userId, amount: -fine, reason: "fine", idempotencyKey: `fine:${raid.id}` });
  const [ended] = await tx.update(casinoRaids).set({ status: escaped ? "escaped" : "caught", fine, endedAt: now }).where(eq(casinoRaids.id, raid.id)).returning();
  return ended!;
}

const locked = async (tx: Db, userId: string, id: string) => {
  const [raid] = await tx.select().from(casinoRaids).where(and(eq(casinoRaids.id, id), eq(casinoRaids.userId, userId))).for("update");
  if (!raid) throw new CasinoError("출동 기록을 찾지 못했어요. 화면을 새로 고쳐 주세요.");
  return raid;
};

/** 도망치기 시작. 이때부터 시간을 잰다. */
export const startRaid = (db: Db, userId: string, id: string, now = new Date()): Promise<RaidView> =>
  db.transaction(async (tx) => {
    let raid = await locked(tx, userId, id);
    if (raid.status === "called") [raid] = (await tx.update(casinoRaids).set({ status: "running", startedAt: now }).where(eq(casinoRaids.id, id)).returning()) as [Raid];
    return view(tx, raid, now);
  });

export const finishRaid = (db: Db, userId: string, id: string, pressed: readonly RaidKey[], now = new Date()): Promise<RaidView> =>
  db.transaction(async (tx) => {
    const raid = await locked(tx, userId, id);
    if (raid.status === "called") throw new CasinoError("아직 도망치기 전이에요.");
    return view(tx, raid.endedAt ? raid : await finish(tx, raid, pressed, now), now);
  });

/** 아직 끝나지 않은 출동. 도망치다 창을 닫아 시간이 지났으면 잡힌 것으로 끝낸 결과를 돌려준다. */
export async function getRaid(db: Db, userId: string, now = new Date()): Promise<RaidView | null> {
  const [raid] = await db.select().from(casinoRaids).where(active(userId)).orderBy(desc(casinoRaids.createdAt)).limit(1);
  if (!raid) return null;
  return raid.startedAt && now.getTime() - raid.startedAt.getTime() > LATE ? finishRaid(db, userId, raid.id, [], now) : view(db, raid, now);
}

/** 도망치다 창을 닫고 돌아오지 않은 출동을 끝낸다. 아직 시작하지 않은 것은 다음에 들어왔을 때 마주친다. */
export async function settleRaids(db: Db, now = new Date()) {
  const rows = await db.select().from(casinoRaids).where(and(eq(casinoRaids.status, "running"), lt(casinoRaids.startedAt, new Date(now.getTime() - LATE))));
  for (const { id, userId } of rows) await finishRaid(db, userId, id, [], now);
}
