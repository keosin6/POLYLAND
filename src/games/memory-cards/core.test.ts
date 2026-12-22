import { expect, it } from "vitest";
import { memoryCore as core, type MemoryState, type MemoryView } from "./core";

const state = (extra: Partial<MemoryState> = {}): MemoryState => ({ level: "easy", deck: [0, 1, 0, 1], matched: [], open: [], turns: 0, ...extra });
const flip = (s: MemoryState, ...cards: number[]) => cards.reduce((acc, card) => core.apply(acc, { card }), s);

it("덮인 카드의 그림은 알리지 않고, 틀린 짝은 다음 카드를 뒤집을 때 덮는다", () => {
  const wrong = flip(state(), 0, 1);
  expect(core.publicView!(wrong)).toMatchObject({ cards: [0, 1, null, null], turns: 1 });
  expect((core.publicView!(flip(wrong, 2)) as MemoryView).cards).toEqual([null, null, 0, null]);
  // 방금 틀린 카드도 바로 다시 뒤집을 수 있다.
  expect(flip(wrong, 0).open).toEqual([0]);
});

it("모두 맞추면 뒤집은 횟수가 기록이다", () => {
  expect(core.result(flip(state(), 0, 1, 0, 2, 1, 3))).toEqual({ over: true, score: 3 });
});

it("맞춘 카드, 같은 카드, 판 밖의 카드는 거부한다", () => {
  expect(() => flip(state(), 0, 0)).toThrow();
  expect(() => flip(state(), 0, 2, 0)).toThrow();
  expect(() => flip(state(), 4)).toThrow();
});

it("난이도마다 모든 그림이 두 장씩 있다", () => {
  for (const [mode, pairs] of [["easy", 8], ["hard", 18]] as const) {
    const { deck } = core.init("seed", mode);
    expect([...deck].sort((a, b) => a - b)).toEqual(Array.from({ length: pairs * 2 }, (_, i) => Math.floor(i / 2)));
  }
});
