import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { casinoRaids, casinoRounds, games } from "@/db/schema";
import { applyPoints, getBalance, InsufficientPointsError, lockAccount } from "@/modules/points/ledger";
import { CASINO_ID, type RoundGameId } from "./config";

/** 화면에 그대로 보여 줄 수 있는 거절 이유. */
export class CasinoError extends Error {}
export type Round = typeof casinoRounds.$inferSelect;

export async function isCasinoOpen(db: Db): Promise<boolean> {
  const [row] = await db.select({ enabled: games.enabled }).from(games).where(eq(games.id, CASINO_ID));
  return row?.enabled ?? true;
}

export async function refuseWhileClosed(db: Db) { if (!(await isCasinoOpen(db))) throw new CasinoError("도박장은 지금 쉬는 중이에요."); }

const short = (need: number) => new CasinoError(`포인트가 ${need} 부족해요. 포인트를 걸지 않고도 할 수 있어요.`);

/** 상대를 기다리기 전에 걸 수 있는지 미리 본다. 실제로 걸 때 openRound가 잠그고 다시 확인한다. */
export async function refuseUnlessBettable(db: Db, userId: string, amount: number) {
  await refuseWhileRaided(db, userId, "duel");
  const balance = await getBalance(db, userId);
  if (balance < amount) throw short(amount - balance);
}

/** 건 포인트를 차감한다. 원장이 계정을 잠그므로 여러 창에서 동시에 걸어도 가진 것보다 많이 걸지 못한다. */
async function charge(tx: Db, userId: string, amount: number, key: string) {
  try {
    await applyPoints(tx, { userId, amount: -amount, reason: "bet", idempotencyKey: key });
  } catch (error) {
    if (error instanceof InsufficientPointsError) throw short(error.required - error.balance);
    throw error;
  }
}

/** 출동한 경찰을 따돌리기 전에는 어떤 놀이도 새로 시작하지 못한다. */
export async function refuseWhileRaided(tx: Db, userId: string, game?: RoundGameId) {
  const [raid] = await tx.select({ id: casinoRaids.id }).from(casinoRaids).where(and(eq(casinoRaids.userId, userId), isNull(casinoRaids.endedAt)));
  if (raid && game === "duel") throw new CasinoError("도박장에 경찰이 출동해 있어요. 도박장에서 먼저 도망친 뒤에 걸 수 있어요.");
  if (raid) throw new CasinoError("경찰이 출동했어요! 먼저 도망쳐야 해요. 화면을 새로 고쳐 주세요.");
}

/** 새 판을 연다. 바깥 트랜잭션 안에서 부른다. */
export async function openRound(tx: Db, userId: string, game: RoundGameId, bet: number, state: unknown, now: Date): Promise<Round> {
  // 대결장은 따로 여닫는다.
  if (game !== "duel") await refuseWhileClosed(tx);
  await lockAccount(tx, userId);
  await refuseWhileRaided(tx, userId, game);
  const [active] = await tx.select({ id: casinoRounds.id }).from(casinoRounds).where(and(eq(casinoRounds.userId, userId), eq(casinoRounds.game, game), sql`${casinoRounds.payout} is null`));
  if (active) throw new CasinoError(game === "seotda" || game === "poker" ? "이미 다른 탁자에 앉아 있어요. 그 자리에서 일어난 뒤에 앉아 주세요." : "이미 진행 중인 판이 있어요. 화면을 새로 고쳐 주세요.");
  const id = crypto.randomUUID();
  if (bet) await charge(tx, userId, bet, `bet:${id}`);
  const [round] = await tx.insert(casinoRounds).values({ id, userId, game, bet, state, startedAt: now }).returning();
  return round!;
}

/** 진행 중인 판에 같은 만큼 더 건다. */
export async function doubleBet(tx: Db, round: Round): Promise<Round> {
  await lockAccount(tx, round.userId);
  if (round.bet) await charge(tx, round.userId, round.bet, `bet:${round.id}:double`);
  const [next] = await tx.update(casinoRounds).set({ bet: round.bet * 2 }).where(eq(casinoRounds.id, round.id)).returning();
  return next!;
}

/** 판을 끝내고 돌려줄 포인트를 지급한다. */
export async function closeRound(tx: Db, round: Pick<Round, "id" | "userId" | "bet">, payout: number, state: unknown, now: Date) {
  const paid = round.bet ? payout : 0;
  await tx.update(casinoRounds).set({ payout: paid, state, endedAt: now }).where(and(eq(casinoRounds.id, round.id), sql`${casinoRounds.payout} is null`));
  if (paid) await applyPoints(tx, { userId: round.userId, amount: paid, reason: "payout", idempotencyKey: `payout:${round.id}` });
}

export const getRounds = (db: Db, ids: readonly string[]) => db.select().from(casinoRounds).where(inArray(casinoRounds.id, [...ids]));
