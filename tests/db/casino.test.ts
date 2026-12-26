import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { casinoRounds, casinoTables, casinoTransfers, games } from "@/db/schema";
import { getCasinoDay } from "@/modules/casino/bank";
import { BUY_IN, CASINO_ID, DAILY_LOSS_LIMIT, DAILY_TABLE_WIN_STOP } from "@/modules/casino/config";
import { timeOf } from "@/modules/casino/crash";
import { getBlackjack, getCrash, moveBlackjack, startBlackjack, startCrash, takeCrash, watchCrash } from "@/modules/casino/solo";
import { ABSENT_MS } from "@/modules/casino/table";
import { getFlows, getTables, playTable, sweepTables } from "@/modules/casino/tables";
import { runDaily } from "@/modules/ops/daily";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { applyPoints, getBalance } from "@/modules/points/ledger";
import { createTestDb, createUser } from "./helpers";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(games).values({ id: CASINO_ID, title: "도박장", scoreOrder: "desc" });
});
afterAll(() => close());

let n = 0;
async function member(points: number) {
  const { id } = await createUser(db);
  if (points) await applyPoints(db, { userId: id, amount: points, reason: "admin_adjust", idempotencyKey: `admin:casino-${n++}` });
  return { id, nickname: `손님${n}` };
}
const sound = async () => expect((await auditPoints(db)).problems).toEqual([]);
const T = new Date("2027-01-05T03:00:00Z"), after = (ms: number) => new Date(T.getTime() + ms);
/** 꺼질 배수를 정한다. 0.97 / (1 - u) */
const crashAt = (point: number) => () => Math.ceil((1 - 0.97 / point) * 1_000_000 + 1);

it("크래시: 받으면 배수만큼 돌려받고, 결과를 다시 물어도 한 번만 지급한다", async () => {
  const { id } = await member(200);
  const round = await startCrash(db, id, 100, null, T, crashAt(5));
  expect(round).toMatchObject({ done: false, elapsed: 0 });
  expect(JSON.stringify(round)).not.toContain("point");
  expect(await getBalance(db, id)).toBe(100);
  await sound();
  // 진행 중에 새로 시작해도 같은 판이 이어진다.
  expect((await startCrash(db, id, 50, null, after(100))).id).toBe(round.id);
  const taken = await takeCrash(db, id, round.id, after(timeOf(2) + 1));
  expect(taken).toMatchObject({ done: true, taken: 2, payout: 200, point: 5 });
  expect(await takeCrash(db, id, round.id, after(timeOf(4)))).toEqual(taken);
  expect(await watchCrash(db, id, round.id)).toEqual(taken);
  expect(await getBalance(db, id)).toBe(300);
  expect((await getPointHistory(db, id, 5)).slice(0, 2)).toMatchObject([{ amount: 200, reason: "payout", casinoGame: "crash" }, { amount: -100, reason: "bet", casinoGame: "crash" }]);
  await sound();
});

it("크래시: 꺼진 뒤에 받거나 남의 판을 건드릴 수 없고, 두고 간 판은 나중에 정리된다", async () => {
  const me = await member(100), other = await member(0);
  const lost = await startCrash(db, me.id, 50, null, T, crashAt(2));
  await expect(takeCrash(db, other.id, lost.id, after(10))).rejects.toThrow("판을 찾지 못했어요");
  expect(await takeCrash(db, me.id, lost.id, after(timeOf(2) + 1))).toMatchObject({ taken: 0, payout: 0 });
  await startCrash(db, me.id, 50, 1.5, T, crashAt(3));
  expect((await getCrash(db, me.id, after(1000))).current).toMatchObject({ done: false, elapsed: 1000 });
  await runDaily(db, after(120_000));
  expect(await getBalance(db, me.id)).toBe(75);
  expect((await getCrash(db, me.id)).recent).toHaveLength(2);
  await sound();
});

it("하루에 정한 만큼만 잃고, 다음 날 다시 걸 수 있다. 연습은 언제나 된다", async () => {
  const { id } = await member(2000), lose = async (bet: number, at = T) => { const r = await startCrash(db, id, bet, null, at, () => 0); return takeCrash(db, id, r.id, new Date(at.getTime() + 1)); };
  for (let i = 0; i < DAILY_LOSS_LIMIT / 100; i++) await lose(100);
  expect(await getCasinoDay(db, id, T)).toMatchObject({ lost: DAILY_LOSS_LIMIT, left: 0 });
  await expect(lose(10)).rejects.toThrow("오늘 잃을 수 있는");
  await expect(playTable(db, { id, nickname: "나" }, "seotda-1", { kind: "sit" }, T.getTime())).rejects.toThrow("오늘 잃을 수 있는");
  expect(await lose(0)).toMatchObject({ done: true, payout: 0 });
  expect(await getBalance(db, id)).toBe(2000 - DAILY_LOSS_LIMIT);
  // 한국 시간 자정(UTC 15시)이 지나면 새로 센다.
  await lose(100, new Date("2027-01-05T15:00:01Z"));
  await sound();
});

it("포인트가 모자라거나 도박장이 닫혀 있으면 시작하지 않는다", async () => {
  const { id } = await member(5);
  await expect(startBlackjack(db, id, 10)).rejects.toThrow("포인트가 5 부족해요");
  await db.update(games).set({ enabled: false }).where(eq(games.id, CASINO_ID));
  await expect(startBlackjack(db, id, 0)).rejects.toThrow("쉬는 중");
  await db.update(games).set({ enabled: true }).where(eq(games.id, CASINO_ID));
  expect(await db.select().from(casinoRounds).where(eq(casinoRounds.userId, id))).toEqual([]);
});

it("블랙잭: 딜러의 덮인 카드는 끝나기 전에 보이지 않고, 같은 선택이 두 번 와도 한 번만 적용된다", async () => {
  const { id } = await member(100_000);
  let doubled = 0;
  for (let i = 0; i < 60; i++) {
    const at = new Date(T.getTime() + i * 86_400_000), before = await getBalance(db, id);
    let view = await startBlackjack(db, id, 100, at);
    if (!view.outcome) {
      expect(view.dealer).toEqual([expect.any(Number), null]);
      expect(await getBlackjack(db, id)).toEqual(view);
      const move = i % 3 === 0 ? "double" : "hit";
      const next = await moveBlackjack(db, id, view.id, move, 2, at);
      expect(await moveBlackjack(db, id, view.id, move, 2, at)).toEqual(next);
      if (move === "double") { doubled++; expect(next).toMatchObject({ bet: 200, player: expect.objectContaining({ length: 3 }) }); }
      view = next.outcome ? next : await moveBlackjack(db, id, view.id, "stand", next.player.length, at);
    }
    expect(view.outcome).not.toBeNull();
    expect(await getBalance(db, id)).toBe(before - view.bet + view.payout);
  }
  expect(doubled).toBeGreaterThan(5);
  await sound();
});

it("블랙잭: 한도를 넘는 두 배 걸기는 거절되고 판은 그대로다", async () => {
  const { id } = await member(100);
  let view = await startBlackjack(db, id, 100, T);
  for (let i = 1; view.outcome; i++) { await applyPoints(db, { userId: id, amount: 100 - (await getBalance(db, id)) || 1, reason: "admin_adjust", idempotencyKey: `admin:bj-${id}-${i}` }); view = await startBlackjack(db, id, 100, new Date(T.getTime() + i * 86_400_000)); }
  const spare = await getBalance(db, id);
  if (spare < 100) await expect(moveBlackjack(db, id, view.id, "double", 2, T)).rejects.toThrow("부족해요");
  expect(await getBlackjack(db, id)).toEqual(view);
  await sound();
});

it("탁자: 앉으면 100포인트를 칩으로 바꾸고, 판을 돌린 뒤 일어나면 남은 만큼 돌려받는다", async () => {
  const a = await member(150), b = await member(150), t = T.getTime();
  await playTable(db, a, "seotda-1", { kind: "sit" }, t);
  await expect(playTable(db, a, "seotda-2", { kind: "sit" }, t)).rejects.toThrow("다른 탁자");
  await expect(playTable(db, a, "seotda3-1", { kind: "sit" }, t)).rejects.toThrow("다른 탁자");
  await expect(playTable(db, a, "seotda-1", { kind: "pick", cards: [0, 1] }, t)).rejects.toThrow("고르는 시간");
  await playTable(db, b, "seotda-1", { kind: "sit" }, t);
  expect(await getBalance(db, a.id)).toBe(50);
  await sound();
  const dealt = await playTable(db, a, "seotda-1", { kind: "look" }, t + 3000);
  expect(dealt.pot).toBe(4);
  const turn = dealt.seats.find((s) => s?.turn)!.id === a.id ? a : b, other = turn === a ? b : a;
  await expect(playTable(db, other, "seotda-1", { kind: "act", step: dealt.step, action: { kind: "call" } }, t + 3500)).rejects.toThrow("할 수 없는 선택");
  await expect(playTable(db, turn, "seotda-1", { kind: "act", step: dealt.step, action: { kind: "raise", to: 9999 } }, t + 3500)).rejects.toThrow("할 수 없는 선택");
  const raised = await playTable(db, turn, "seotda-1", { kind: "act", step: dealt.step, action: { kind: "raise", to: 10 } }, t + 4000);
  await expect(playTable(db, turn, "seotda-1", { kind: "act", step: dealt.step, action: { kind: "raise", to: 10 } }, t + 4000)).rejects.toThrow("그사이 차례가");
  const ended = await playTable(db, other, "seotda-1", { kind: "act", step: raised.step, action: { kind: "fold" } }, t + 5000);
  expect(ended.last!.rows.find((r) => r.id === turn.id)!.net).toBe(2);
  expect(await db.select().from(casinoTransfers)).toMatchObject([{ fromUser: other.id, toUser: turn.id, amount: 2 }]);
  await sound();
  await playTable(db, turn, "seotda-1", { kind: "leave" }, t + 5500);
  expect(await getBalance(db, turn.id)).toBe(152);
  // 아무 말 없이 떠난 사람도 정리하면 칩을 돌려받는다.
  await sweepTables(db, t + ABSENT_MS + 10_000);
  expect(await getBalance(db, other.id)).toBe(148);
  expect((await db.select().from(casinoTables).where(eq(casinoTables.id, "seotda-1")))[0]!.chips).toBe(0);
  await sound();
});

it("연습 탁자는 포인트가 없어도 앉고, 포인트가 바뀌지 않는다", async () => {
  const me = await member(0), t = T.getTime();
  await playTable(db, me, "poker-free", { kind: "sit" }, t);
  const view = await playTable(db, me, "poker-free", { kind: "look" }, t + 2500);
  expect(view.seats.filter((s) => s?.bot)).toHaveLength(2);
  expect(view.seats.filter((s) => s?.playing)).toHaveLength(3);
  expect((await getTables(db, me.id, t + 2600)).find((x) => x.id === "poker-free")).toEqual({ id: "poker-free", people: [me.nickname], playing: true, mine: true });
  await playTable(db, me, "poker-free", { kind: "leave" }, t + 3000);
  expect(await getBalance(db, me.id)).toBe(0);
  await sound();
});

it("탁자에서 하루에 많이 딴 사람은 새로 앉지 못하고, 한쪽으로 쏠린 짝은 운영실에 보인다", async () => {
  const winner = await member(100), loser = await member(100), at = new Date();
  await db.insert(casinoRounds).values({ userId: winner.id, game: "poker", bet: 0, payout: DAILY_TABLE_WIN_STOP, startedAt: at, endedAt: at });
  await expect(playTable(db, winner, "poker-1", { kind: "sit" }, at.getTime())).rejects.toThrow("내일 다시");
  await db.delete(casinoRounds).where(eq(casinoRounds.userId, winner.id));
  await playTable(db, loser, "poker-1", { kind: "sit" }, at.getTime());
  await db.insert(casinoTransfers).values([{ tableId: "poker-1", fromUser: loser.id, toUser: winner.id, amount: 400 }, { tableId: "poker-1", fromUser: winner.id, toUser: loser.id, amount: 50 }]);
  const { users } = await import("@/db/schema");
  for (const u of [winner, loser]) await db.update(users).set({ nickname: u.nickname }).where(eq(users.id, u.id));
  expect(await getFlows(db, new Date(at.getTime() - 1000))).toEqual([expect.objectContaining({ from: loser.nickname, to: winner.nickname, amount: BUY_IN * 3.5, hands: 2 })]);
});
