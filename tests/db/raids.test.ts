import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { casinoRaids, casinoRounds, games } from "@/db/schema";
import { CASINO_ID } from "@/modules/casino/config";
import type { RaidKey } from "@/modules/casino/raid";
import { callRaid, finishRaid, getRaid, isRaided, startRaid } from "@/modules/casino/raids";
import { getStep, moveStep, playQuick, startBlackjack, startStep } from "@/modules/casino/solo";
import { runDaily } from "@/modules/ops/daily";
import { auditPoints } from "@/modules/points/audit";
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
  if (points) await applyPoints(db, { userId: id, amount: points, reason: "admin_adjust", idempotencyKey: `admin:raid-${n++}` });
  return id;
}
const sound = async () => expect((await auditPoints(db)).problems).toEqual([]);
const T = new Date("2027-01-05T03:00:00Z"), after = (ms: number) => new Date(T.getTime() + ms), always = () => true;
/** 룰렛에 걸어 잃는다. */
const spin = async (id: string, at = T) => (await playQuick(db, id, "roulette", 10, "red", at, () => 0)).id!;
const keysOf = async (id: string) => (await db.select().from(casinoRaids).where(eq(casinoRaids.id, id)))[0]!.keys as RaidKey[];

it("바로 끝나는 놀이: 배수만큼 돌려받고, 연습은 아무것도 남기지 않는다", async () => {
  const id = await member(100);
  expect(await playQuick(db, id, "roulette", 50, "n0", T, () => 0)).toMatchObject({ multiplier: 36, payout: 1800, detail: [0] });
  expect(await getBalance(db, id)).toBe(1850);
  await spin(id);
  await playQuick(db, id, "dice", 10, "odd", T, (() => { let k = 0; return () => k++; })());
  expect(await getBalance(db, id)).toBe(1849);
  await expect(playQuick(db, id, "race", 10, "horse", T)).rejects.toThrow("다시 골라");
  const rows = await db.select().from(casinoRounds).where(eq(casinoRounds.userId, id));
  expect(await playQuick(db, id, "slots", 0, "go", T)).toMatchObject({ id: null, payout: 0 });
  expect(await db.select().from(casinoRounds).where(eq(casinoRounds.userId, id))).toHaveLength(rows.length);
  await sound();
});

it("보물 상자: 함정 자리는 끝나기 전에 보이지 않고, 같은 선택이 두 번 와도 한 번만 적용된다", async () => {
  const id = await member(100), roll = (max: number) => max - 1;
  const start = await startStep(db, id, "chests", 50, 3, T, roll);
  expect(start).toMatchObject({ trapsAt: null, traps: 3, count: 0, multiplier: 1 });
  const { state } = (await db.select().from(casinoRounds).where(eq(casinoRounds.id, start.id)))[0]!, traps = (state as { traps: number[] }).traps;
  const safe = [0, 1, 2, 3, 4, 5].filter((i) => !traps.includes(i));
  await expect(moveStep(db, id, "chests", start.id, "take", 0, T)).rejects.toThrow("할 수 없는 선택");
  const one = await moveStep(db, id, "chests", start.id, safe[0]!, 0, T);
  expect(await moveStep(db, id, "chests", start.id, safe[1]!, 0, T)).toEqual(one);
  expect(await getStep(db, id, "chests")).toEqual(one);
  expect(JSON.stringify(one)).toContain('"trapsAt":null');
  const taken = await moveStep(db, id, "chests", start.id, "take", 1, T);
  expect(taken).toMatchObject({ over: "taken", payout: Math.floor(50 * one.multiplier), trapsAt: traps });
  expect(await moveStep(db, id, "chests", start.id, "take", 1, T)).toEqual(taken);
  const next = await startStep(db, id, "chests", 50, 3, T, roll);
  await expect(moveStep(db, await member(0), "chests", next.id, 0, 0, T)).rejects.toThrow("판을 찾지 못했어요");
  expect(await moveStep(db, id, "chests", next.id, traps[0]!, 0, T)).toMatchObject({ over: "lost", payout: 0 });
  expect(await getBalance(db, id)).toBe(100 + taken.payout - 100);
  await sound();
});

it("하이로우: 맞힌 만큼 쌓아 받고, 틀리면 잃는다", async () => {
  const id = await member(100);
  const start = await startStep(db, id, "hilo", 10, 5, T, () => 6);
  const won = await moveStep(db, id, "hilo", start.id, "up", 0, T, () => 12);
  expect(won).toMatchObject({ cards: [6, 12], over: null, count: 1, next: { down: null } });
  expect(await moveStep(db, id, "hilo", start.id, "up", 1, T, () => 0)).toMatchObject({ over: "lost", payout: 0 });
  expect(await getBalance(db, id)).toBe(90);
  await sound();
});

it("출동: 따돌리면 벌금이 없고, 따돌리기 전에는 새 판을 시작할 수 없다", async () => {
  const id = await member(1000), round = await spin(id);
  const raid = (await callRaid(db, id, round, T, always))!;
  expect(raid).toMatchObject({ status: "called", keys: [], fine: 198 });
  expect(await callRaid(db, id, round, T, always)).toBeNull();
  await expect(spin(id)).rejects.toThrow("먼저 도망쳐야");
  await expect(playQuick(db, id, "slots", 0, "go", T)).rejects.toThrow("먼저 도망쳐야");
  await expect(startBlackjack(db, id, 0, T)).rejects.toThrow("먼저 도망쳐야");
  await expect(finishRaid(db, id, raid.id, [], T)).rejects.toThrow("도망치기 전");
  await expect(startRaid(db, await member(0), raid.id, T)).rejects.toThrow("찾지 못했어요");
  // 도망치기를 누르기 전에는 시간이 흐르지 않는다.
  expect(await getRaid(db, id, after(3_600_000))).toMatchObject({ status: "called" });
  const running = await startRaid(db, id, raid.id, T);
  expect(running).toMatchObject({ status: "running", leftMs: 5000 });
  expect(await startRaid(db, id, raid.id, after(2000))).toMatchObject({ leftMs: 3000 });
  expect(await finishRaid(db, id, raid.id, running.keys, after(4500))).toMatchObject({ status: "escaped", fine: 0 });
  expect(await getBalance(db, id)).toBe(990);
  // 잠시 동안은 다시 오지 않는다.
  expect(await callRaid(db, id, await spin(id, after(60_000)), after(60_000), always)).toBeNull();
  expect(await callRaid(db, id, await spin(id, after(700_000)), after(700_000), always)).not.toBeNull();
  await sound();
});

it("출동: 틀리거나 늦으면 벌금을 한 번만 내고, 그날은 더 오지 않는다", async () => {
  const id = await member(1010), raid = (await callRaid(db, id, await spin(id), T, always))!;
  await startRaid(db, id, raid.id, T);
  const keys = await keysOf(raid.id);
  // 다 맞게 눌렀어도 늦으면 잡힌다.
  expect(await finishRaid(db, id, raid.id, keys, after(8001))).toMatchObject({ status: "caught", fine: 200 });
  expect(await finishRaid(db, id, raid.id, keys, after(9000))).toMatchObject({ status: "caught", fine: 200 });
  expect(await getBalance(db, id)).toBe(800);
  expect(await callRaid(db, id, await spin(id, after(3_600_000)), after(3_600_000), always)).toBeNull();
  const tomorrow = after(24 * 3_600_000);
  expect(await callRaid(db, id, await spin(id, tomorrow), tomorrow, always)).not.toBeNull();
  await sound();
});

it("출동: 도망치다 창을 닫으면 돌아왔을 때나 매일 점검 때 잡힌 것으로 끝난다", async () => {
  const a = await member(40), b = await member(10);
  for (const id of [a, b]) await startRaid(db, id, (await callRaid(db, id, await spin(id), T, always))!.id, T);
  expect(await getRaid(db, a, after(6000))).toMatchObject({ status: "running" });
  expect(await getRaid(db, a, after(9000))).toMatchObject({ status: "caught", fine: 30 });
  expect(await getRaid(db, a, after(9100))).toBeNull();
  expect(await getBalance(db, a)).toBe(0);
  expect(await runDaily(db, after(60_000))).toBe(0);
  expect(await db.select({ status: casinoRaids.status, fine: casinoRaids.fine }).from(casinoRaids).where(eq(casinoRaids.userId, b))).toEqual([{ status: "caught", fine: 0 }]);
  await sound();
});

it("출동 확률은 4%쯤이고, 같은 판은 다시 물어도 같다", () => {
  const ids = Array.from({ length: 20_000 }, () => crypto.randomUUID()), hits = ids.filter(isRaided);
  expect(hits.length / ids.length).toBeCloseTo(0.04, 1);
  expect(hits.length).toBeGreaterThan(600);
  expect(hits.length).toBeLessThan(1000);
  expect(hits.every(isRaided)).toBe(true);
});
