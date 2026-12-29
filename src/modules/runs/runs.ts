import { randomBytes } from "node:crypto";
import { and, count, desc, eq, gt, gte, inArray, max, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { avatarEquips, gameBests, gameRuns, games, users } from "@/db/schema";
import { findGame, GAME_CATALOG, modesOf, rewardFor } from "@/games/catalog";
import { GAME_CORES } from "@/games/cores";
import { verifyReplay } from "@/games/sdk/replay";
import type { ReplayLog } from "@/games/sdk/types";
import { startOfKstDay } from "@/lib/time";
import { awardAchievements, type AchievementAward } from "@/modules/achievements/achievements";
import { bonusFor } from "@/modules/avatar/perks";
import { awardMissions } from "@/modules/missions/missions";
import { applyPoints, lockAccount } from "@/modules/points/ledger";

const HOUR = 3_600_000;
const LIFETIME = 6 * HOUR;
const STARTS_PER_MINUTE = 20;
export const REPLAY_LIMITS = { maxEvents: 20_000, maxTicks: 60 * 60 * 60 * 2 };

type Run = typeof gameRuns.$inferSelect;
export type RunErrorCode = "unknown_game" | "closed" | "too_many" | "not_found" | "ended" | "illegal_input";

/** 사용자가 이해할 수 있는 이유로 요청을 거부할 때 던진다. */
export class RunError extends Error {
  constructor(readonly code: RunErrorCode) {
    super(code);
    this.name = "RunError";
  }
}

export type RunResult =
  | { status: "verified"; score: number; isBest: boolean; previousBest: number | null; reward: number; /** reward 가운데 코디 덤 */ bonus: number; capped: boolean; missions: { title: string; reward: number }[]; achievements: AchievementAward[] }
  | { status: "failed" }
  | { status: "rejected" };

export interface StartedRun { runId: string; seed: string | null; view: unknown }

/** server 방식의 진행 상태. evidence 열에 저장한다. */
interface ServerProgress { state: unknown; firstInputAt: number | null; inputs: number }

export async function startRun(db: Db, userId: string, gameId: string, mode: string, now = new Date()): Promise<StartedRun> {
  const game = findGame(gameId);
  const core = GAME_CORES[gameId];
  if (!game || game.status !== "live" || !core || !modesOf(game).some((m) => m.id === mode)) throw new RunError("unknown_game");

  return db.transaction(async (tx) => {
    // 같은 사람이 동시에 누른 시작 요청을 차례로 처리한다.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("no key update");
    const [row] = await tx.select({ enabled: games.enabled }).from(games).where(eq(games.id, gameId));
    if (!row?.enabled) throw new RunError("closed");
    const [recent] = await tx.select({ n: count() }).from(gameRuns).where(and(eq(gameRuns.userId, userId), gt(gameRuns.startedAt, new Date(now.getTime() - 60_000))));
    if (recent!.n >= STARTS_PER_MINUTE) throw new RunError("too_many");

    await tx.update(gameRuns).set({ status: "abandoned", endedAt: now }).where(and(eq(gameRuns.userId, userId), eq(gameRuns.gameId, gameId), eq(gameRuns.status, "active")));
    const seed = randomBytes(16).toString("hex");
    const onServer = game.verification === "server";
    const state = onServer ? core.init(seed, mode) : null;
    const [run] = await tx
      .insert(gameRuns)
      .values({
        userId, gameId, mode, seed, rulesetVersion: core.rulesetVersion, startedAt: now, expiresAt: new Date(now.getTime() + LIFETIME),
        evidence: onServer ? ({ state, firstInputAt: null, inputs: 0 } satisfies ServerProgress) : null,
      })
      .returning({ id: gameRuns.id });
    return { runId: run!.id, seed: onServer ? null : seed, view: onServer ? core.publicView!(state) : null };
  });
}

/** 판을 잠그고 아직 진행 중인지 확인한다. 만료되었거나 규칙이 바뀐 판은 닫는다. */
async function lockRun(tx: Db, userId: string, runId: string, now: Date) {
  const [run] = await tx.select().from(gameRuns).where(and(eq(gameRuns.id, runId), eq(gameRuns.userId, userId))).for("update");
  if (!run) throw new RunError("not_found");
  const game = findGame(run.gameId), core = GAME_CORES[run.gameId];
  if (!game || !core) throw new RunError("closed");
  let active = run.status === "active";
  if (active && (now > run.expiresAt || run.rulesetVersion !== core.rulesetVersion)) {
    await tx.update(gameRuns).set({ status: "abandoned", endedAt: now }).where(eq(gameRuns.id, run.id));
    active = false;
  }
  return { run, game, core, active };
}

/** 오늘(한국 시간) 이 게임으로 받은 포인트. 코디 덤은 세지 않는다. */
export async function getRewardToday(db: Db, userId: string, gameId: string, now = new Date()): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${gameRuns.reward} - ${gameRuns.bonus}), 0)::int` })
    .from(gameRuns)
    .where(and(eq(gameRuns.userId, userId), eq(gameRuns.gameId, gameId), gte(gameRuns.startedAt, new Date(startOfKstDay(now).getTime() - LIFETIME)), gte(gameRuns.endedAt, startOfKstDay(now))));
  return row!.total;
}

/**
 * 검증이 끝난 판을 기록하고 보상한다. 같은 게임의 판은 한 번에 하나만 진행되고 그 행을 잠근 채 부르므로,
 * 동시에 끝낸 판이 하루 상한을 함께 넘는 일은 없다.
 */
async function record(tx: Db, run: Run, score: number, evidence: unknown, now: Date): Promise<RunResult> {
  // 서로 다른 게임을 동시에 끝내도 미션을 빠뜨리거나 두 번 주지 않도록 먼저 계정을 잠근다.
  await lockAccount(tx, run.userId);
  const game = findGame(run.gameId)!;
  const earned = rewardFor(game, run.mode, score);
  const base = earned && Math.min(earned, Math.max(0, game.reward!.dailyCap - (await getRewardToday(tx, run.userId, run.gameId, now))));
  // 덤은 화면이 보낸 값이 아니라 지금 실제로 입고 있는 것으로 정한다.
  const bonus = base && bonusFor(base, (await tx.select({ id: avatarEquips.itemId }).from(avatarEquips).where(eq(avatarEquips.userId, run.userId))).map((e) => e.id));
  const reward = base + bonus;
  await tx.update(gameRuns).set({ status: "verified", score, reward, bonus, evidence, endedAt: now, durationMs: now.getTime() - run.startedAt.getTime() }).where(eq(gameRuns.id, run.id));
  const key = and(eq(gameBests.userId, run.userId), eq(gameBests.gameId, run.gameId), eq(gameBests.mode, run.mode));
  const [previous] = await tx.select({ score: gameBests.score }).from(gameBests).where(key);
  const better = game.scoreOrder === "desc" ? sql`${gameBests.score} < excluded.score` : sql`${gameBests.score} > excluded.score`;
  const updated = await tx
    .insert(gameBests)
    .values({ userId: run.userId, gameId: run.gameId, mode: run.mode, runId: run.id, score, achievedAt: now })
    .onConflictDoUpdate({ target: [gameBests.userId, gameBests.gameId, gameBests.mode], set: { runId: run.id, score, achievedAt: now }, setWhere: better })
    .returning({ runId: gameBests.runId });
  if (reward) await applyPoints(tx, { userId: run.userId, amount: reward, reason: "game_reward", idempotencyKey: `run:${run.id}` });
  // 미션을 채운 수로 받는 업적이 있으므로 미션을 먼저 처리한다.
  const missions = await awardMissions(tx, run.userId, now);
  const achievements = await awardAchievements(tx, run.userId, now);
  return { status: "verified", score, isBest: updated.length > 0, previousBest: previous?.score ?? null, reward, bonus, capped: base < earned, missions, achievements };
}

/** 이미 끝난 판의 결과. 축하할 미션과 업적은 처음 끝났을 때만 알린다. */
async function storedResult(tx: Db, run: Run): Promise<RunResult | null> {
  if (run.status === "rejected" || run.status === "failed") return { status: run.status };
  if (run.status !== "verified") return null;
  const [best] = await tx.select({ id: gameBests.runId }).from(gameBests).where(eq(gameBests.runId, run.id));
  return { status: "verified", score: run.score!, isBest: !!best, previousBest: null, reward: run.reward, bonus: run.bonus, capped: run.reward - run.bonus < rewardFor(findGame(run.gameId)!, run.mode, run.score!), missions: [], achievements: [] };
}

/** inputs는 지금까지 적용한 입력의 수. 응답을 받지 못한 화면이 자기 입력이 적용되었는지 안다. */
export interface TurnReply { view: unknown; result: RunResult | null; inputs: number }

/** server 방식: 지금 판의 모습을 다시 알려 준다. 입력을 보내고 응답을 받지 못했을 때 쓴다. */
export async function syncRun(db: Db, userId: string, runId: string, now = new Date()): Promise<TurnReply> {
  const outcome = await db.transaction(async (tx) => {
    const { run, game, core, active } = await lockRun(tx, userId, runId, now);
    if (game.verification !== "server") throw new RunError("illegal_input");
    const result = active ? null : await storedResult(tx, run);
    if (!active && !result) return null;
    const { state, inputs } = run.evidence as ServerProgress;
    return { view: core.publicView!(state), result, inputs };
  });
  if (!outcome) throw new RunError("ended");
  return outcome;
}

/** server 방식: 입력 하나를 적용한다. 판이 끝나면 결과까지 기록한다. */
export async function applyInput(db: Db, userId: string, runId: string, raw: unknown, now = new Date()): Promise<TurnReply> {
  const outcome = await db.transaction(async (tx) => {
    const { run, game, core, active } = await lockRun(tx, userId, runId, now);
    // 여기서 던지면 만료 처리까지 되돌아가므로 트랜잭션 밖에서 던진다.
    if (!active) return null;
    if (game.verification !== "server") throw new RunError("illegal_input");
    const progress = run.evidence as ServerProgress;
    let state: unknown;
    try {
      state = core.apply(progress.state, core.parseInput(raw));
    } catch {
      throw new RunError("illegal_input");
    }
    const firstInputAt = progress.firstInputAt ?? now.getTime();
    const evidence: ServerProgress = { state, firstInputAt, inputs: progress.inputs + 1 };
    const { over, failed, score } = core.result(state);
    const view = core.publicView!(state);
    if (!over) {
      await tx.update(gameRuns).set({ evidence }).where(eq(gameRuns.id, run.id));
      return { view, result: null, inputs: evidence.inputs };
    }
    if (failed) {
      await tx.update(gameRuns).set({ status: "failed", evidence, endedAt: now, durationMs: now.getTime() - run.startedAt.getTime() }).where(eq(gameRuns.id, run.id));
      return { view, result: { status: "failed" } as const, inputs: evidence.inputs };
    }
    return { view, result: await record(tx, run, game.timed ? Math.max(1, now.getTime() - firstInputAt) : score, evidence, now), inputs: evidence.inputs };
  });
  if (!outcome) throw new RunError("ended");
  return outcome;
}

/** replay와 bounded 방식: 입력 기록을 다시 계산해 점수를 정한다. 같은 판을 다시 내면 처음 결과를 돌려준다. */
export async function finishRun(db: Db, userId: string, runId: string, log: ReplayLog, now = new Date()): Promise<RunResult> {
  const outcome = await db.transaction(async (tx): Promise<RunResult | null> => {
    const { run, game, core, active } = await lockRun(tx, userId, runId, now);
    if (game.verification === "server") throw new RunError("illegal_input");
    if (!active) return storedResult(tx, run);

    const elapsed = now.getTime() - run.startedAt.getTime();
    const checked = verifyReplay(core, run.seed, run.mode, log, REPLAY_LIMITS);
    if ("failed" in checked) {
      await tx.update(gameRuns).set({ status: "failed", evidence: log, endedAt: now, durationMs: elapsed }).where(eq(gameRuns.id, run.id));
      return { status: "failed" };
    }
    const reason = !checked.ok ? checked.reason : elapsed < checked.minDurationMs ? "too_fast" : null;
    if (!checked.ok || reason) {
      await tx.update(gameRuns).set({ status: "rejected", rejectReason: reason, evidence: log, endedAt: now, durationMs: elapsed }).where(eq(gameRuns.id, run.id));
      return { status: "rejected" };
    }
    return record(tx, run, checked.score, log, now);
  });
  if (!outcome) throw new RunError("ended");
  return outcome;
}

export interface BestRecord { gameId: string; mode: string; score: number }
export const getBests = (db: Db, userId: string): Promise<BestRecord[]> =>
  db.select({ gameId: gameBests.gameId, mode: gameBests.mode, score: gameBests.score }).from(gameBests).where(eq(gameBests.userId, userId));

export interface RecentRun { id: string; gameId: string; mode: string; score: number; endedAt: Date }
export async function getRecentRuns(db: Db, userId: string, limit: number, gameId?: string): Promise<RecentRun[]> {
  const rows = await db
    .select({ id: gameRuns.id, gameId: gameRuns.gameId, mode: gameRuns.mode, score: gameRuns.score, endedAt: gameRuns.endedAt })
    .from(gameRuns)
    .where(and(eq(gameRuns.userId, userId), eq(gameRuns.status, "verified"), gameId ? eq(gameRuns.gameId, gameId) : undefined))
    .orderBy(desc(gameRuns.startedAt))
    .limit(limit);
  return rows as RecentRun[];
}

/** 운영자가 잠시 닫은 게임. */
export async function getClosedGames(db: Db): Promise<Set<string>> {
  const rows = await db.select({ id: games.id }).from(games).where(eq(games.enabled, false));
  return new Set(rows.map((r) => r.id));
}

/** 아직 해 보지 않았거나 가장 오래 쉰 게임을 권한다. */
export async function getSuggestedGame(db: Db, userId: string) {
  const closed = await getClosedGames(db);
  const live = GAME_CATALOG.filter((g) => g.status === "live" && !closed.has(g.id));
  const rows = await db
    .select({ gameId: gameRuns.gameId, last: max(gameRuns.startedAt) })
    .from(gameRuns)
    .where(and(eq(gameRuns.userId, userId), inArray(gameRuns.gameId, live.map((g) => g.id))))
    .groupBy(gameRuns.gameId);
  const last = new Map(rows.map((r) => [r.gameId, r.last?.getTime() ?? 0]));
  return [...live].sort((a, b) => (last.get(a.id) ?? 0) - (last.get(b.id) ?? 0))[0];
}
