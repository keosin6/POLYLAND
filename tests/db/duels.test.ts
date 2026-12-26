import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { duelResults, duels, duelSeats, games, users } from "@/db/schema";
import { findMatch, getDuels, getRecentDuels, getTallies, playDuel, settleDuels, sweepDuels, type DuelRequest } from "@/modules/duel/duels";
import { DUEL_ID } from "@/modules/duel/games";
import { getCasinoDay } from "@/modules/casino/bank";
import { getFlows } from "@/modules/casino/tables";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { applyPoints, getBalance } from "@/modules/points/ledger";
import { FIRST_MS } from "@/modules/duel/room";
import { createTestDb, createUser } from "./helpers";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => { ({ db, close } = await createTestDb()); await db.insert(games).values({ id: DUEL_ID, title: "대결", scoreOrder: "desc" }); });
afterAll(() => close());
const person = async () => (await createUser(db)).id;
let now = 1_800_000_000_000;
const send = (who: string, id: string, r: object) => playDuel(db, who, id, { step: -1, ...r } as DuelRequest, now);

it("상대를 찾아 체스를 두고, 전적이 남는다", async () => {
  const [a, b, guest] = await Promise.all([person(), person(), person()]) as [string, string, string];
  const id = await findMatch(db, a, "chess", "", 0, now);
  expect(await getDuels(db, b, now)).toMatchObject([{ id, title: "체스", playing: false, mine: false }]);
  // 다른 놀이를 찾으면 새 방이 생기고, 같은 놀이를 찾으면 기다리던 방에 앉는다.
  const other = await findMatch(db, guest, "omok", "", 0, now);
  expect(other).not.toBe(id);
  expect(await findMatch(db, b, "chess", "", 0, now)).toBe(id);
  const start = await send(a, id, { kind: "look" });
  expect(start.view).toMatchObject({ phase: "play", moves: 0, gameId: "chess" });
  expect((await playDuel(db, guest, id, { kind: "look", step: start.step }, now)).view).toBeUndefined();
  // 두고 있을 때 다시 찾으면 두던 방으로 돌아온다.
  expect(await findMatch(db, a, "janggi", "", 0, now)).toBe(id);
  await expect(send(a, other, { kind: "sit", setup: "" })).rejects.toThrow("두고 있는 대결");
  const white = start.view!.seats[start.view!.first]!.id, black = white === a ? b : a;
  const moves = [[53, 45], [12, 28], [54, 38], [3, 39]] as const;
  for (const [i, [from, to]] of moves.entries()) { now += 1000; await send(i % 2 ? black : white, id, { kind: "move", moves: i, move: { from, to } }); }
  const end = await send(guest, id, { kind: "look" });
  expect(end.view).toMatchObject({ phase: "over", result: { reason: "체크메이트" } });
  expect(await getTallies(db, black)).toEqual({ chess: { win: 1, draw: 0, lose: 0 } });
  expect(await getTallies(db, white)).toEqual({ chess: { win: 0, draw: 0, lose: 1 } });
  expect(await getRecentDuels(db, white)).toMatchObject([{ title: "체스", outcome: "짐", reason: "체크메이트" }]);
  // 모두 나가면 방은 사라지고 결과는 남는다.
  await send(a, id, { kind: "leave" }); await send(b, id, { kind: "leave" });
  await expect(send(a, id, { kind: "look" })).rejects.toThrow("방이 닫혔어요");
  expect(await db.select().from(duelResults)).toHaveLength(1);
});

it("두다가 떠난 방은 시간 초과로 끝나고 정리된다", async () => {
  const [a, b] = await Promise.all([person(), person()]) as [string, string];
  const id = await findMatch(db, a, "alkkagi", "", 0, now);
  await findMatch(db, b, "alkkagi", "", 0, now);
  const { view } = await send(a, id, { kind: "look" }), one = view!.first, order = [view!.seats[one]!.id, view!.seats[one ? 0 : 1]!.id] as const;
  await send(order[0], id, { kind: "move", moves: 0, move: { stone: 0, dx: 0, dy: -100 } });
  await send(order[1], id, { kind: "move", moves: 1, move: { stone: 6, dx: 0, dy: 100 } });
  now += 200_000;
  await sweepDuels(db, now);
  expect(await db.select().from(duels).where(eq(duels.id, id))).toEqual([]);
  expect(await db.select().from(duelSeats)).toEqual([]);
  expect((await db.select().from(duelResults)).at(-1)).toMatchObject({ gameId: "alkkagi", reason: "시간 초과", moves: 2, winnerId: order[1] });
  await db.update(games).set({ enabled: false });
  await expect(findMatch(db, a, "omok", "", 0, now)).rejects.toThrow("쉬는 중");
  await db.update(games).set({ enabled: true });
});

const rich = async (amount: number) => { const id = await person(); if (amount) await applyPoints(db, { userId: id, amount, reason: "admin_adjust", idempotencyKey: `admin:duel-${id}` }); return id; };
const sound = async () => expect((await auditPoints(db)).problems).toEqual([]);
const held = (...ids: string[]) => Promise.all(ids.map((id) => getBalance(db, id)));
/** 두 사람이 앉아 시작한 대결. 먼저 두는 사람이 앞에 온다. */
async function match(stake: number, a: string, b: string) {
  const id = await findMatch(db, a, "othello", "", stake, now);
  expect(await findMatch(db, b, "othello", "", stake, now)).toBe(id);
  const view = (await send(a, id, { kind: "look" })).view!;
  return { id, order: (view.first ? [b, a] : [a, b]) as [string, string] };
}
const open2 = async (id: string, [x, y]: [string, string]) => {
  await send(x, id, { kind: "move", moves: 0, move: { cell: 19 } });
  await send(y, id, { kind: "move", moves: 1, move: { cell: 18 } });
};

it("포인트를 걸면 시작할 때 둘 다 내고, 이긴 사람이 모두 받는다", async () => {
  const [a, b, poor] = await Promise.all([rich(200), rich(200), rich(20)]) as [string, string, string];
  await expect(findMatch(db, poor, "othello", "", 30, now)).rejects.toThrow("포인트가 10 부족해요");
  const id = await findMatch(db, a, "othello", "", 30, now);
  expect(await held(a)).toEqual([200]);
  // 거는 포인트가 다르면 짝이 되지 않는다.
  const free = await findMatch(db, poor, "othello", "", 0, now);
  expect(free).not.toBe(id);
  await expect(send(poor, id, { kind: "sit", setup: "" })).rejects.toThrow("부족해요");
  expect(await findMatch(db, b, "othello", "", 30, now)).toBe(id);
  expect(await held(a, b)).toEqual([170, 170]);
  await sound();
  const view = (await send(a, id, { kind: "look" })).view!;
  expect(view).toMatchObject({ stake: 30, phase: "play" });
  expect(JSON.stringify(view)).not.toContain("rounds");
  await open2(id, view.first ? [b, a] : [a, b]);
  expect(await held(a, b)).toEqual([170, 170]);
  await sound();
  await send(a, id, { kind: "resign" });
  await expect(send(b, id, { kind: "resign" })).rejects.toThrow("이미 끝났어요");
  expect(await held(a, b)).toEqual([170, 230]);
  await sound();
  expect((await getPointHistory(db, b, 2))).toMatchObject([{ amount: 60, reason: "payout", casinoGame: "duel" }, { amount: -30, reason: "bet", casinoGame: "duel" }]);
  expect(await getRecentDuels(db, b)).toMatchObject([{ outcome: "이김", stake: 30 }]);
  // 한 판 더 하면 다시 내고, 비기면 돌려받는다.
  await send(a, id, { kind: "again", setup: "" });
  expect(await held(a, b)).toEqual([170, 230]);
  await send(b, id, { kind: "again", setup: "" });
  expect(await held(a, b)).toEqual([140, 200]);
  await send(a, id, { kind: "draw" }); await send(b, id, { kind: "draw" });
  expect(await held(a, b)).toEqual([170, 230]);
  await sound();
});

it("첫 수도 두지 않으면 돌려주고, 두다가 사라지면 진 것으로 셈한다", async () => {
  const [a, b, c] = await Promise.all([rich(100), rich(100), rich(100)]) as [string, string, string];
  const { id, order: [x, y] } = await match(50, a, b);
  expect(await held(a, b)).toEqual([50, 50]);
  // 시간이 지난 뒤 새 사람이 들어오면, 앞 판을 돌려주고 새 판의 포인트를 낸다.
  now += FIRST_MS + 1;
  await send(y, id, { kind: "look" });
  expect(await held(a, b)).toEqual([100, 100]);
  await sound();
  expect(await findMatch(db, c, "othello", "", 50, now)).toBe(id);
  expect(await held(x, y, c)).toEqual([100, 50, 50]);
  const first = (await send(c, id, { kind: "look" })).view!, one = first.seats[first.first]!.id, two = one === c ? y : c;
  await open2(id, [one, two]);
  now += 100_000;
  await settleDuels(db, now);
  expect(await held(one, two)).toEqual([50, 150]);
  await sound();
});

it("상대가 그사이 포인트를 써 버렸으면 그 자리만 비우고 새 상대를 기다린다", async () => {
  const [a, b] = await Promise.all([rich(100), rich(100)]) as [string, string];
  const id = await findMatch(db, a, "chess", "", 100, now);
  await applyPoints(db, { userId: a, amount: -60, reason: "admin_adjust", idempotencyKey: `admin:spent-${a}` });
  expect(await findMatch(db, b, "chess", "", 100, now)).toBe(id);
  expect((await send(b, id, { kind: "look" })).view).toMatchObject({ phase: "wait", seats: [null, { id: b }] });
  expect(await held(a, b)).toEqual([40, 100]);
  expect(await db.select().from(duelSeats).where(eq(duelSeats.userId, a))).toEqual([]);
  await send(b, id, { kind: "leave" });
  await sound();
});

it("하루에 500까지만 잃고, 한 사람에게 쏠린 포인트는 운영실에 보인다", async () => {
  const [loser, winner] = await Promise.all([rich(2000), rich(2000)]) as [string, string];
  for (let i = 0; i < 5; i++) {
    const { id, order } = await match(100, loser, winner);
    await open2(id, order);
    await send(loser, id, { kind: "resign" });
    await send(loser, id, { kind: "leave" }); await send(winner, id, { kind: "leave" });
  }
  expect(await held(loser, winner)).toEqual([1500, 2500]);
  await expect(findMatch(db, loser, "othello", "", 10, now)).rejects.toThrow("500포인트를 다 썼어요");
  expect(await getCasinoDay(db, winner, new Date(now))).toMatchObject({ tableWon: 500, lost: 0 });
  // 걸지 않는 대결은 계속할 수 있다.
  const free = await findMatch(db, loser, "omok", "", 0, now);
  await send(loser, free, { kind: "leave" });
  expect((await getFlows(db, new Date(now - 86_400_000))).filter((f) => f.fromId === loser)).toEqual([]);
  await db.update(users).set({ nickname: "진사람" }).where(eq(users.id, loser));
  await db.update(users).set({ nickname: "딴사람" }).where(eq(users.id, winner));
  expect(await getFlows(db, new Date(now - 86_400_000))).toMatchObject([{ from: "진사람", to: "딴사람", amount: 500, hands: 5 }]);
  // 여러 사람이 한 사람에게 몰아주어도 1,000에서 멈춘다.
  const other = await rich(500);
  for (let i = 0; i < 5; i++) {
    const { id, order } = await match(100, other, winner);
    await open2(id, order);
    await send(other, id, { kind: "leave" }); await send(winner, id, { kind: "leave" });
  }
  await expect(findMatch(db, winner, "othello", "", 10, now)).rejects.toThrow("1000포인트를 땄어요");
  await sound();
});
