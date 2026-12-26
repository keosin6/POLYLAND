import { expect, it } from "vitest";
import type { Roll } from "./cards";
import { quickGame, RACERS, ROWS, SYMBOLS, type QuickId } from "./quick";
import { fineFor, RAID_LENGTH, raidKeys, readPresses } from "./raid";
import { CHESTS, hiloChances, nextMultiplier, startSteps, step, stepMultiplier, TRAPS, type StepState } from "./steps";

/** 나올 수 있는 모든 난수를 하나씩 넣어 평균 배수를 정확히 센다. */
function average(id: QuickId, pick: string, sizes: number[]) {
  const total = sizes.reduce((a, b) => a * b, 1);
  let sum = 0;
  for (let n = 0; n < total; n++) {
    let rest = n, i = 0;
    const roll: Roll = (max) => { const size = sizes[i++] ?? 1; expect(max).toBeGreaterThanOrEqual(size); const v = rest % size; rest = Math.floor(rest / size); return v; };
    sum += quickGame(id).play(pick, roll).multiplier;
  }
  return sum / total;
}
const SPACE: Partial<Record<QuickId, number[]>> = { slots: [16, 16, 16], roulette: [37], dice: [6, 6], plinko: Array(ROWS).fill(2) as number[] };

it("바로 끝나는 놀이는 어디에 걸어도 적힌 만큼 돌려받는다", () => {
  for (const [id, sizes] of Object.entries(SPACE) as [QuickId, number[]][]) for (const pick of quickGame(id).picks) {
    const back = average(id, pick.id, sizes) * 100;
    expect(back, `${id} ${pick.id}`).toBeGreaterThan(94);
    expect(back, `${id} ${pick.id}`).toBeLessThan(97.5);
  }
  for (const r of RACERS) expect(r.weight * r.pays, r.id).toBeCloseTo(95, -0.5);
  expect(RACERS.reduce((s, r) => s + r.weight, 0)).toBe(100);
  expect(SYMBOLS.reduce((s, r) => s + r.weight, 0)).toBe(16);
});

it("경주의 1등은 처음 뽑힌 동물이고, 다섯이 모두 한 번씩 들어온다", () => {
  const { multiplier, detail } = quickGame("race").play("turtle", (max) => max - 1);
  expect(detail[0]).toBe(4);
  expect([...detail].sort()).toEqual([0, 1, 2, 3, 4]);
  expect(multiplier).toBe(13.5);
});

it("하이로우: 맞힐 때마다 확률만큼 배수가 커지고, 언제나 맞는 쪽은 고를 수 없다", () => {
  const at = (rank: number): StepState => ({ kind: "hilo", cards: [rank], raw: 1, over: null });
  for (let rank = 0; rank < 13; rank++) for (const move of ["up", "down"] as const) {
    const chance = hiloChances(rank)[move];
    if (chance === 13) { expect(step(at(rank), move, () => 0)).toBeNull(); continue; }
    const won = Array.from({ length: 52 }, (_, c) => step(at(rank), move, () => c)!).filter((s) => s.over !== "lost");
    expect(won).toHaveLength(chance * 4);
    expect((won.length / 52) * stepMultiplier(won[0]!), `${rank} ${move}`).toBeCloseTo(0.96, 1);
    expect(stepMultiplier(won[0]!)).toBe(nextMultiplier(at(rank), move));
  }
  expect(step(at(5), "take", () => 0)).toBeNull();
});

it("보물 상자: 함정을 열면 끝나고, 20배에 닿으면 저절로 받는다", () => {
  for (const traps of TRAPS) {
    let s: StepState = startSteps("chests", traps, (max) => max - 1);
    if (s.kind !== "chests") throw new Error();
    expect(new Set(s.traps).size).toBe(traps);
    expect(step(s, s.traps[0]!, () => 0)).toMatchObject({ over: "lost" });
    expect(step(s, CHESTS, () => 0)).toBeNull();
    const at = s.traps, safe = Array.from({ length: CHESTS }, (_, i) => i).filter((i) => !at.includes(i));
    let chance = 1;
    for (const [i, box] of safe.entries()) {
      chance *= (CHESTS - traps - i) / (CHESTS - i);
      s = step(s, box, () => 0)!;
      if (s.over) break;
      expect(chance * stepMultiplier(s)).toBeCloseTo(0.96, 1);
      expect(step(s, box, () => 0)).toBeNull();
    }
    expect(s.over).toBe("taken");
    expect(stepMultiplier(s)).toBe(20);
  }
});

it("도망치기: 한 번은 틀려도 되고 두 번 틀리면 잡힌다. 벌금은 가진 만큼을 넘지 않는다", () => {
  const keys = raidKeys((max) => Math.floor(Math.random() * max)), wrong = keys[0] === "up" ? "down" : "up";
  expect(keys).toHaveLength(RAID_LENGTH);
  expect(readPresses(keys, keys).escaped).toBe(true);
  expect(readPresses(keys, [wrong, ...keys]).escaped).toBe(true);
  expect(readPresses(keys, [wrong, wrong, ...keys])).toMatchObject({ failed: true, escaped: false, at: 0 });
  expect(readPresses(keys, keys.slice(1)).escaped).toBe(false);
  expect(readPresses(keys, []).escaped).toBe(false);
  expect([0, 30, 100, 700, 1500, 9999].map(fineFor)).toEqual([0, 30, 100, 140, 300, 500]);
});
