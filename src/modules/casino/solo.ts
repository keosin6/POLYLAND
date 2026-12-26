import { randomInt } from "node:crypto";
import { and, desc, eq, isNotNull, isNull, lt } from "drizzle-orm";
import type { Db } from "@/db";
import { casinoRounds } from "@/db/schema";
import { blackjackPayout, dealBlackjack, handValue, playBlackjack, type BlackjackMove, type BlackjackOutcome, type BlackjackState } from "./blackjack";
import { CasinoError, closeRound, doubleBet, openRound, refuseWhileClosed, refuseWhileRaided, type Round } from "./bank";
import { crashEndsAt, rollCrash, settleCrash, type CrashState } from "./crash";
import type { Roll } from "./cards";
import { quickGame, quickPayout, type QuickId } from "./quick";
import { nextMultiplier, startSteps, step, stepMultiplier, stepsTaken, type StepId, type StepMove, type StepState } from "./steps";

const secure: Roll = (max) => randomInt(max);

const activeRound = async (db: Db, userId: string, game: "crash" | "blackjack" | StepId) =>
  (await db.select().from(casinoRounds).where(and(eq(casinoRounds.userId, userId), eq(casinoRounds.game, game), isNull(casinoRounds.payout))))[0];

async function lockRound(tx: Db, userId: string, id: string, game: string): Promise<Round> {
  const [round] = await tx.select().from(casinoRounds).where(and(eq(casinoRounds.id, id), eq(casinoRounds.userId, userId), eq(casinoRounds.game, game))).for("update");
  if (!round) throw new CasinoError("판을 찾지 못했어요. 새 판을 시작해 주세요.");
  return round;
}

// ---- 크래시 ----
export type CrashView =
  | { id: string; bet: number; auto: number | null; done: false; elapsed: number }
  | { id: string; bet: number; auto: number | null; done: true; /** 풍등이 꺼진 배수 */ point: number; /** 받은 배수. 못 받았으면 0 */ taken: number; payout: number };

function viewCrash(round: Round, now: Date): CrashView {
  const { point, auto, taken } = round.state as CrashState, base = { id: round.id, bet: round.bet, auto };
  return round.payout === null ? { ...base, done: false, elapsed: now.getTime() - round.startedAt.getTime() } : { ...base, done: true, point, taken: taken ?? 0, payout: round.payout };
}

async function resolveCrash(tx: Db, round: Round, now: Date, takeNow: boolean): Promise<Round> {
  if (round.payout !== null) return round;
  const state = round.state as CrashState, taken = settleCrash(state, now.getTime() - round.startedAt.getTime(), takeNow);
  if (taken === null) return round;
  const payout = Math.floor(round.bet * taken + 1e-9), next = { ...state, taken };
  await closeRound(tx, round, payout, next, now);
  return { ...round, payout, state: next, endedAt: now };
}

export const startCrash = (db: Db, userId: string, bet: number, auto: number | null, now = new Date(), roll = secure): Promise<CrashView> =>
  db.transaction(async (tx) => {
    // 창을 닫아 끝내지 못한 판이 있으면 먼저 정리한다. 아직 떠 있으면 그 판을 이어서 보여 준다.
    const old = await activeRound(tx, userId, "crash");
    if (old) {
      const settled = await resolveCrash(tx, await lockRound(tx, userId, old.id, "crash"), now, false);
      if (settled.payout === null) return viewCrash(settled, now);
    }
    return viewCrash(await openRound(tx, userId, "crash", bet, { point: rollCrash(roll), auto } satisfies CrashState, now), now);
  });

export const takeCrash = (db: Db, userId: string, id: string, now = new Date()): Promise<CrashView> =>
  db.transaction(async (tx) => viewCrash(await resolveCrash(tx, await lockRound(tx, userId, id, "crash"), now, true), now));

/** 풍등이 꺼지거나 저절로 받을 때까지 기다렸다가 결과를 알린다. 기다리는 동안 DB 연결을 잡지 않는다. */
export async function watchCrash(db: Db, userId: string, id: string, sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))): Promise<CrashView> {
  const [round] = await db.select().from(casinoRounds).where(and(eq(casinoRounds.id, id), eq(casinoRounds.userId, userId), eq(casinoRounds.game, "crash")));
  if (!round) throw new CasinoError("판을 찾지 못했어요. 새 판을 시작해 주세요.");
  if (round.payout === null) await sleep(Math.max(0, round.startedAt.getTime() + crashEndsAt(round.state as CrashState) - Date.now()) + 15);
  return db.transaction(async (tx) => { const now = new Date(); return viewCrash(await resolveCrash(tx, await lockRound(tx, userId, id, "crash"), now, false), now); });
}

export async function getCrash(db: Db, userId: string, now = new Date()): Promise<{ current: CrashView | null; recent: { point: number; taken: number }[] }> {
  const old = await activeRound(db, userId, "crash");
  const current = old ? await db.transaction(async (tx) => viewCrash(await resolveCrash(tx, await lockRound(tx, userId, old.id, "crash"), now, false), now)) : null;
  const rows = await db.select({ state: casinoRounds.state }).from(casinoRounds).where(and(eq(casinoRounds.userId, userId), eq(casinoRounds.game, "crash"), isNotNull(casinoRounds.payout))).orderBy(desc(casinoRounds.startedAt)).limit(10);
  return { current: current?.done ? null : current, recent: rows.map(({ state }) => { const { point, taken } = state as CrashState; return { point, taken: taken ?? 0 }; }) };
}

/** 화면을 닫고 돌아오지 않은 판을 끝낸다. */
export async function settleCrashes(db: Db, now = new Date()) {
  const rows = await db.select({ id: casinoRounds.id, userId: casinoRounds.userId }).from(casinoRounds).where(and(eq(casinoRounds.game, "crash"), isNull(casinoRounds.payout), lt(casinoRounds.startedAt, new Date(now.getTime() - 60_000))));
  for (const { id, userId } of rows) await db.transaction(async (tx) => resolveCrash(tx, await lockRound(tx, userId, id, "crash"), now, false));
}

// ---- 블랙잭 ----
export interface BlackjackView { id: string; bet: number; player: number[]; /** 끝나기 전에는 딜러의 둘째 장이 null이다. */ dealer: (number | null)[]; total: number; dealerTotal: number; canDouble: boolean; outcome: BlackjackOutcome | null; payout: number }

function viewBlackjack(round: Round): BlackjackView {
  const { player, dealer, outcome } = round.state as BlackjackState;
  return {
    id: round.id, bet: round.bet, player, dealer: outcome ? dealer : [dealer[0]!, null], total: handValue(player).total, dealerTotal: handValue(outcome ? dealer : [dealer[0]!]).total,
    canDouble: !outcome && player.length === 2, outcome, payout: round.payout ?? 0,
  };
}

async function saveBlackjack(tx: Db, round: Round, state: BlackjackState, now: Date): Promise<BlackjackView> {
  if (!state.outcome) {
    await tx.update(casinoRounds).set({ state }).where(eq(casinoRounds.id, round.id));
    return viewBlackjack({ ...round, state });
  }
  const payout = blackjackPayout(state.outcome, round.bet);
  await closeRound(tx, round, payout, state, now);
  return viewBlackjack({ ...round, state, payout, endedAt: now });
}

export const startBlackjack = (db: Db, userId: string, bet: number, now = new Date(), roll = secure): Promise<BlackjackView> =>
  db.transaction(async (tx) => {
    const old = await activeRound(tx, userId, "blackjack");
    if (old) return viewBlackjack(old);
    const state = dealBlackjack(roll);
    return saveBlackjack(tx, await openRound(tx, userId, "blackjack", bet, state, now), state, now);
  });

/** count는 화면에 보이는 내 카드 수. 응답이 끊겨 다시 보낸 선택이 두 번 적용되지 않게 한다. */
export const moveBlackjack = (db: Db, userId: string, id: string, move: BlackjackMove, count: number, now = new Date()): Promise<BlackjackView> =>
  db.transaction(async (tx) => {
    let round = await lockRound(tx, userId, id, "blackjack");
    const state = round.state as BlackjackState;
    if (state.outcome || state.player.length !== count) return viewBlackjack(round);
    if (move === "double") {
      if (count !== 2) throw new CasinoError("두 장일 때만 두 배로 걸 수 있어요.");
      round = await doubleBet(tx, round, now);
    }
    return saveBlackjack(tx, round, playBlackjack(state, move), now);
  });

export async function getBlackjack(db: Db, userId: string): Promise<BlackjackView | null> {
  const round = await activeRound(db, userId, "blackjack");
  return round ? viewBlackjack(round) : null;
}

// ---- 바로 결과가 나오는 놀이 ----
export interface QuickView { /** 연습 판은 남기지 않아 번호가 없다. */ id: string | null; bet: number; pick: string; multiplier: number; payout: number; detail: number[] }

export async function playQuick(db: Db, userId: string, game: QuickId, bet: number, pick: string, now = new Date(), roll = secure): Promise<QuickView> {
  const rules = quickGame(game);
  if (!rules.picks.some((p) => p.id === pick)) throw new CasinoError("걸 곳을 다시 골라 주세요.");
  if (!bet) {
    await refuseWhileClosed(db);
    await refuseWhileRaided(db, userId);
    return { id: null, bet, pick, payout: 0, ...rules.play(pick, roll) };
  }
  return db.transaction(async (tx) => {
    const round = await openRound(tx, userId, game, bet, null, now), result = rules.play(pick, roll), payout = quickPayout(bet, result.multiplier);
    await closeRound(tx, round, payout, { pick, ...result }, now);
    return { id: round.id, bet, pick, payout, ...result };
  });
}

// ---- 한 걸음씩 가는 놀이 ----
export interface StepView {
  id: string; bet: number; count: number; multiplier: number; over: StepState["over"]; payout: number;
  /** 맞히면 될 배수. 언제나 맞는 쪽은 null */ next: { up: number | null; down: number | null; open: number | null };
  cards: number[]; opened: number[]; /** 함정의 수 */ traps: number; /** 끝난 뒤에만 보여 주는 함정 자리 */ trapsAt: number[] | null;
}

function viewStep(round: Round): StepView {
  const s = round.state as StepState, edge = s.kind === "hilo" && !s.over ? s.cards.at(-1)! % 13 : null;
  return {
    id: round.id, bet: round.bet, count: stepsTaken(s), multiplier: stepMultiplier(s), over: s.over, payout: round.payout ?? 0,
    next: { up: edge === null || edge === 0 ? null : nextMultiplier(s, "up"), down: edge === null || edge === 12 ? null : nextMultiplier(s, "down"), open: s.kind === "chests" && !s.over ? nextMultiplier(s, "open") : null },
    cards: s.kind === "hilo" ? s.cards : [], opened: s.kind === "chests" ? s.opened : [], traps: s.kind === "chests" ? s.traps.length : 0, trapsAt: s.kind === "chests" && s.over ? s.traps : null,
  };
}

export const startStep = (db: Db, userId: string, game: StepId, bet: number, traps: number, now = new Date(), roll = secure): Promise<StepView> =>
  db.transaction(async (tx) => {
    const old = await activeRound(tx, userId, game);
    return viewStep(old ?? (await openRound(tx, userId, game, bet, startSteps(game, traps, roll), now)));
  });

/** count는 화면에 보이는 걸음 수. 응답이 끊겨 다시 보낸 선택이 두 번 적용되지 않게 한다. */
export const moveStep = (db: Db, userId: string, game: StepId, id: string, move: StepMove, count: number, now = new Date(), roll = secure): Promise<StepView> =>
  db.transaction(async (tx) => {
    const round = await lockRound(tx, userId, id, game), old = round.state as StepState;
    if (old.over || stepsTaken(old) !== count) return viewStep(round);
    const state = step(old, move, roll);
    if (!state) throw new CasinoError("지금은 할 수 없는 선택이에요.");
    if (!state.over) {
      await tx.update(casinoRounds).set({ state }).where(eq(casinoRounds.id, round.id));
      return viewStep({ ...round, state });
    }
    const payout = state.over === "taken" ? Math.floor(round.bet * stepMultiplier(state) + 1e-9) : 0;
    await closeRound(tx, round, payout, state, now);
    return viewStep({ ...round, state, payout: round.bet ? payout : 0, endedAt: now });
  });

export async function getStep(db: Db, userId: string, game: StepId): Promise<StepView | null> {
  const round = await activeRound(db, userId, game);
  return round ? viewStep(round) : null;
}
