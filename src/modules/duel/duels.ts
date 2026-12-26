import { randomInt } from "node:crypto";
import { and, desc, eq, gt, inArray, lt, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { Db } from "@/db";
import { duelResults, duels, duelSeats, games, users } from "@/db/schema";
import { CasinoError, closeRound, openRound, refuseUnlessBettable } from "@/modules/casino/bank";
import { lockAccount } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { DUEL_ID, findDuel, type DuelGameId } from "./games";
import { ABSENT_MS, act, advance, DuelError, emptyDuel, seatOf, vacate, type DuelAction, type DuelState, type Finished, type Pair } from "./room";
import type { Side } from "./types";

const coin = () => randomInt(2) as Side;
const SEEN_EVERY = 20_000;
const GONE = "방이 닫혔어요. 상대를 새로 찾아 주세요.";

export async function isDuelOpen(db: Db) {
  const [row] = await db.select({ enabled: games.enabled }).from(games).where(eq(games.id, DUEL_ID));
  return row?.enabled ?? true;
}

/** 도박장의 거절 이유를 대결의 거절 이유로 바꾼다. */
const refused = (error: unknown) => (error instanceof CasinoError ? new DuelError(error.message) : error);

/**
 * 끝난 판의 셈을 치르고, 새로 시작한 판의 포인트를 두 사람에게서 받는다. 이긴 사람이 모두 가져가고, 비기거나 시작하지 못한 판은 돌려준다.
 * 계정은 회원 id 순서로 먼저 모두 잠가, 여러 방이 서로 기다리는 일이 없게 한다. 상대가 낼 수 없으면 상대의 자리를 비운다.
 */
async function settle(tx: Db, id: string, stake: number, s: DuelState, old: DuelState, done: Finished | undefined, me: string | undefined, now: number) {
  if (!stake) return;
  const ended = old.rounds && !s.rounds ? old.rounds.map((round, n) => ({ id: round, userId: old.seats[n]!.id, bet: stake })) : [];
  const starting = s.phase === "play" && !s.rounds ? s.seats.map((x) => x!.id) : [], date = new Date(now);
  for (const user of [...new Set([...ended.map((r) => r.userId), ...starting])].sort()) await lockAccount(tx, user);
  for (const round of ended) await closeRound(tx, round, done?.winnerId ? (done.winnerId === round.userId ? stake * 2 : 0) : stake, { duel: id }, date);
  if (!starting.length) return;
  let at: Side = 0;
  try {
    s.rounds = await tx.transaction(async (inner) => {
      const rounds: string[] = [];
      for (at of [0, 1] as const) rounds.push((await openRound(inner, starting[at]!, "duel", stake, { duel: id }, date)).id);
      return rounds as Pair<string>;
    });
  } catch (error) {
    if (!(error instanceof CasinoError) || starting[at] === me) throw refused(error);
    vacate(s, at, now);
  }
}

/** 방을 잠그고 밀린 일과 change를 적용한다. 방이 없으면 false. 두 자리가 모두 비면 방을 지운다. */
async function update(db: Db, id: string, now: number, change?: (state: DuelState, game: DuelGameId) => Finished | null, me?: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(duels).where(eq(duels.id, id)).for("update");
    if (!row) return false;
    const s = row.state as DuelState, game = row.gameId as DuelGameId, old = JSON.stringify(s), before = s.seats.map((x) => x?.id);
    const rows = await tx.select().from(duelSeats).where(eq(duelSeats.duelId, id));
    const seen = [0, 1].map((n) => rows.find((r) => r.seat === n)?.seenAt.getTime() ?? 0) as Pair<number>;
    const done = [advance(s, seen, now), change?.(s, game) ?? null].filter((f) => f !== null);
    if (done.length) await tx.insert(duelResults).values(done.map((f) => ({ ...f, gameId: game, stake: row.stake, endedAt: new Date(now) })));
    await settle(tx, id, row.stake, s, JSON.parse(old) as DuelState, done[0], me, now);
    for (const seat of [0, 1] as const) {
      const id2 = s.seats[seat]?.id;
      if (before[seat] === id2) continue;
      if (before[seat]) await tx.delete(duelSeats).where(and(eq(duelSeats.userId, before[seat]!), eq(duelSeats.duelId, id)));
      if (!id2) continue;
      const added = await tx.insert(duelSeats).values({ userId: id2, duelId: id, seat, seenAt: new Date(now) }).onConflictDoNothing().returning({ seat: duelSeats.seat });
      if (!added.length) throw new DuelError("다른 방에 앉아 있어요. 그 방에서 나온 뒤에 들어와 주세요.");
    }
    if (!s.seats[0] && !s.seats[1]) { await tx.delete(duels).where(eq(duels.id, id)); return true; }
    if (JSON.stringify(s) !== old) await tx.update(duels).set({ state: s, phase: s.phase, until: s.until, step: row.step + 1 }).where(eq(duels.id, id));
    return true;
  });
}

/** 새 방에 앉기 전에 앉아 있던 방을 비운다. 아직 두고 있는 대결이 있으면 그 방의 id를 돌려준다. */
async function leaveOld(db: Db, userId: string, now: number, except?: string): Promise<string | null> {
  const [seat] = await db.select({ id: duelSeats.duelId }).from(duelSeats).where(eq(duelSeats.userId, userId));
  if (!seat || seat.id === except) return null;
  let playing = false;
  await update(db, seat.id, now, (s, game) => { if (seatOf(s, userId) === null) return null; playing = s.phase === "play"; return playing ? null : act(s, game, userId, { kind: "leave" }, { now, coin }); });
  return playing ? seat.id : null;
}

/** 기다리는 사람이 있으면 그 방에 앉고, 없으면 방을 만들어 기다린다. 두던 대결이 있으면 그 방으로 간다. */
export async function findMatch(db: Db, userId: string, game: DuelGameId, setup: string, stake: number, now = Date.now()): Promise<string> {
  const busy = await leaveOld(db, userId, now);
  if (busy) return busy;
  if (!(await isDuelOpen(db))) throw new DuelError("대결은 지금 쉬는 중이에요.");
  if (stake) await refuseUnlessBettable(db, userId, stake, new Date(now)).catch((error) => { throw refused(error); });
  const findWaiting = (tx: Pick<Db, "select">) => tx.select({ id: duels.id }).from(duels).innerJoin(duelSeats, eq(duelSeats.duelId, duels.id)).where(and(eq(duels.gameId, game), eq(duels.stake, stake), eq(duels.phase, "wait"), gt(duelSeats.seenAt, new Date(now - ABSENT_MS)))).orderBy(duels.createdAt).limit(5);
  for (let attempt = 0; ; attempt++) {
    for (const { id } of await findWaiting(db)) {
      let sat = false;
      await update(db, id, now, (s, g) => { if (s.phase !== "wait" || !s.seats.some(Boolean) || s.seats.every(Boolean)) return null; act(s, g, userId, { kind: "sit", setup }, { now, coin }); sat = true; return null; }, userId);
      if (sat) return id;
    }
    const opened = await openRoom(attempt >= 5);
    if (opened) return opened;
  }
  /** 새 방을 연다. 같은 순간에 찾은 사람들이 저마다 방을 열고 엇갈리지 않게, 한 명씩 다시 확인하고 연다. */
  function openRoom(must: boolean) { return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`duel:${game}:${stake}`}))`);
    if (!must && (await findWaiting(tx)).length) return null;
    const state = emptyDuel({ id: userId, setup }, now), [row] = await tx.insert(duels).values({ gameId: game, stake, state, until: state.until }).returning({ id: duels.id });
    const added = await tx.insert(duelSeats).values({ userId, duelId: row!.id, seat: 0, seenAt: new Date(now) }).onConflictDoNothing().returning({ seat: duelSeats.seat });
    if (!added.length) throw new DuelError("다른 창에서 이미 상대를 찾고 있어요.");
    return row!.id;
  }); }
}

export interface PlayerView { id: string; name: string; items: string[] }
export interface DuelView extends Pick<DuelState, "phase" | "first" | "game" | "moves" | "offer" | "again" | "result"> { gameId: DuelGameId; stake: number; seats: Pair<PlayerView | null> }
/** step이 그대로면 view를 보내지 않는다. */
export interface DuelNews { step: number; /** 제한 시간까지 남은 ms */ left: number; view?: DuelView }
export type DuelRequest = { step: number } & ({ kind: "look" } | DuelAction);

async function news(db: Db, id: string, known: number, now: number): Promise<DuelNews> {
  const [row] = await db.select({ step: duels.step, until: duels.until, gameId: duels.gameId, stake: duels.stake, state: sql<DuelState | null>`case when ${duels.step} <> ${known} then ${duels.state} end` }).from(duels).where(eq(duels.id, id));
  if (!row) throw new DuelError(GONE);
  const { step, until, state: s } = row, result: DuelNews = { step, left: Math.max(0, until - now) };
  if (!s) return result;
  const ids = s.seats.flatMap((x) => (x ? [x.id] : [])), names = ids.length ? await db.select({ id: users.id, name: users.nickname }).from(users).where(inArray(users.id, ids)) : [];
  const player = async (n: Side): Promise<PlayerView | null> => { const seat = s.seats[n]; return seat && { id: seat.id, name: names.find((u) => u.id === seat.id)?.name ?? "떠난 조직원", items: await getEquippedItems(db, seat.id) }; };
  const { phase, first, game, moves, offer, again, result: end } = s;
  result.view = { gameId: row.gameId as DuelGameId, stake: row.stake, phase, first, game, moves, offer, again, result: end, seats: [await player(0), await player(1)] };
  return result;
}

export async function playDuel(db: Db, userId: string, id: string, { step, ...action }: DuelRequest, now = Date.now()): Promise<DuelNews> {
  await db.update(duelSeats).set({ seenAt: new Date(now) }).where(and(eq(duelSeats.userId, userId), eq(duelSeats.duelId, id), lt(duelSeats.seenAt, new Date(now - SEEN_EVERY))));
  if (action.kind === "look") {
    const [row] = await db.select({ until: duels.until }).from(duels).where(eq(duels.id, id));
    if (!row) throw new DuelError(GONE);
    if (now >= row.until) await update(db, id, now);
    return news(db, id, step, now);
  }
  if ((action.kind === "sit" || action.kind === "again") && !(await isDuelOpen(db))) throw new DuelError("대결은 지금 쉬는 중이에요.");
  if (action.kind === "sit" && (await leaveOld(db, userId, now, id))) throw new DuelError("두고 있는 대결이 있어요. 먼저 끝내 주세요.");
  if (!(await update(db, id, now, (s, game) => act(s, game, userId, action, { now, coin }), userId))) throw new DuelError(GONE);
  if (action.kind === "leave") return { step: -1, left: 0 };
  return news(db, id, step, now);
}

export interface DuelSummary { id: string; stake: number; gameId: DuelGameId; title: string; playing: boolean; names: string[]; mine: boolean }
/** 지금 사람이 있는 방. 기다리는 방이 먼저 나온다. */
export async function getDuels(db: Db, userId: string, now = Date.now()): Promise<DuelSummary[]> {
  const rows = await db
    .select({ id: duels.id, gameId: duels.gameId, stake: duels.stake, phase: duels.phase, name: users.nickname, userId: users.id })
    .from(duels).innerJoin(duelSeats, eq(duelSeats.duelId, duels.id)).innerJoin(users, eq(users.id, duelSeats.userId))
    .where(gt(duelSeats.seenAt, new Date(now - ABSENT_MS))).orderBy(duels.createdAt, duelSeats.seat).limit(120);
  const all = new Map<string, DuelSummary>();
  for (const r of rows) {
    const one = all.get(r.id) ?? { id: r.id, stake: r.stake, gameId: r.gameId as DuelGameId, title: findDuel(r.gameId)?.title ?? "대결", playing: r.phase !== "wait", names: [], mine: false };
    one.names.push(r.name ?? "떠난 조직원");
    one.mine ||= r.userId === userId;
    all.set(r.id, one);
  }
  return [...all.values()].sort((a, b) => Number(a.playing) - Number(b.playing));
}

export interface Tally { win: number; draw: number; lose: number }
/** 놀이별 내 전적 */
export async function getTallies(db: Db, userId: string): Promise<Partial<Record<DuelGameId, Tally>>> {
  const rows = await db
    .select({ gameId: duelResults.gameId, win: sql<number>`(count(*) filter (where ${duelResults.winnerId} = ${userId}))::int`, draw: sql<number>`(count(*) filter (where ${duelResults.winnerId} is null))::int`, all: sql<number>`count(*)::int` })
    .from(duelResults).where(or(eq(duelResults.firstId, userId), eq(duelResults.secondId, userId))).groupBy(duelResults.gameId);
  return Object.fromEntries(rows.map(({ gameId, win, draw, all }) => [gameId, { win, draw, lose: all - win - draw }]));
}
const rival = alias(users, "rival");
export async function getRecentDuels(db: Db, userId: string, limit = 6) {
  const rows = await db.select({ id: duelResults.id, gameId: duelResults.gameId, winnerId: duelResults.winnerId, reason: duelResults.reason, stake: duelResults.stake, rival: rival.nickname }).from(duelResults)
    .innerJoin(rival, eq(rival.id, sql`case when ${duelResults.firstId} = ${userId} then ${duelResults.secondId} else ${duelResults.firstId} end`))
    .where(or(eq(duelResults.firstId, userId), eq(duelResults.secondId, userId))).orderBy(desc(duelResults.id)).limit(limit);
  return rows.map((r) => ({ id: r.id, stake: r.stake, title: findDuel(r.gameId)?.title ?? "대결", rival: r.rival ?? "떠난 조직원", outcome: r.winnerId === null ? "비김" : r.winnerId === userId ? "이김" : "짐", reason: r.reason }));
}

/** 시간이 지난 방을 정리한다. 두 사람이 모두 창을 닫은 대결도 셈을 치른다. */
export async function settleDuels(db: Db, now = Date.now()) {
  for (const { id } of await db.select({ id: duels.id }).from(duels).where(lt(duels.until, now)).limit(50)) await update(db, id, now);
}
/** 하루 한 번, 모두 떠나 멈춘 방을 정리한다. 두 번 돌면 두던 방도 결과를 남기고 비워진다. */
export async function sweepDuels(db: Db, now = Date.now()) {
  for (let i = 0; i < 2; i++) for (const { id } of await db.select({ id: duels.id }).from(duels).where(lt(duels.until, now + i * ABSENT_MS)).limit(200)) await update(db, id, now + i * ABSENT_MS);
}
