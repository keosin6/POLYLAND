import { expect, it } from "vitest";
import { isLegal, solitaireCore as core, type SolitaireInput, type SolitaireState, type SolitaireView } from "./core";

const view = (s: SolitaireState) => core.publicView!(s) as SolitaireView;
const cardsOf = (s: SolitaireState) => [...s.stock, ...s.waste, ...s.tableau.flatMap((p) => [...p.down, ...p.up]), ...s.foundations.flatMap((n, suit) => Array.from({ length: n }, (_, r) => suit * 13 + r))].sort((a, b) => a - b);
const DECK = Array.from({ length: 52 }, (_, i) => i);

function options(v: SolitaireView): SolitaireInput[] {
  const list: SolitaireInput[] = [];
  for (const from of ["w", 0, 1, 2, 3, 4, 5, 6] as const) list.push({ from, to: "f", n: 1 });
  for (let from = 0; from < 7; from++) for (let to = 0; to < 7; to++) {
    const n = v.tableau[from]!.up.length;
    // 의미 없는 왕복을 피한다: 뒤집을 카드가 있을 때만 줄을 통째로 옮긴다.
    if (v.tableau[from]!.down) list.push({ from, to, n });
  }
  for (let to = 0; to < 7; to++) list.push({ from: "w", to, n: 1 });
  return list.filter((i) => isLegal(v, i));
}

it("아무렇게나 두어도 카드가 사라지거나 늘지 않고, 이기는 판도 나온다", () => {
  let wins = 0;
  for (let seed = 0; seed < 60; seed++) {
    let state = core.init(`deal${seed}`, "default"), idle = 0;
    expect(state.tableau.map((p) => p.down.length + p.up.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    while (!core.result(state).over && idle < 60) {
      if (isLegal(view(state), "finish")) { state = core.apply(state, "finish"); break; }
      const move = options(view(state))[0];
      idle = move ? 0 : idle + 1;
      if (!move && !isLegal(view(state), "draw")) break;
      state = core.apply(state, move ?? "draw");
      expect(cardsOf(state)).toEqual(DECK);
    }
    if (view(state).won) { wins++; expect(core.result(state)).toMatchObject({ over: true, failed: false }); expect(core.result(state).score).toBeGreaterThanOrEqual(520); }
  }
  expect(wins).toBeGreaterThan(0);
});

it("색이 번갈아 하나씩 작아지게만 놓을 수 있고, 빈 줄에는 킹만 놓는다", () => {
  // 스페이드 A=0, 하트 A=13, 다이아몬드 A=26, 클로버 A=39
  const state: SolitaireState = { stock: [], waste: [5], foundations: [1, 0, 0, 0], tableau: [{ down: [40], up: [19 + 13 - 13] }, { down: [], up: [] }, { down: [], up: [1] }, { down: [], up: [12] }, { down: [3], up: [6] }, { down: [], up: [4] }, { down: [], up: [30] }], moves: 0, ended: false };
  const v = view(state);
  expect(isLegal(v, { from: "w", to: 0, n: 1 })).toBe(true); // 검은 6을 빨간 7 위에
  expect(isLegal(v, { from: "w", to: 4, n: 1 })).toBe(false); // 같은 색
  expect(isLegal(v, { from: "w", to: 1, n: 1 })).toBe(false); // 빈 줄에 6
  expect(isLegal(v, { from: 3, to: 1, n: 1 })).toBe(true); // 빈 줄에 킹
  expect(isLegal(v, { from: 2, to: "f", n: 1 })).toBe(true); // A 위에 2
  expect(isLegal(v, { from: 5, to: "f", n: 1 })).toBe(false);
  expect(isLegal(v, "finish")).toBe(false);
  expect(core.apply(state, { from: "w", to: 0, n: 1 }).tableau[0]).toEqual({ down: [40], up: [19, 5] });
  expect(() => core.apply(state, { from: "w", to: 1, n: 1 })).toThrow();
});

it("뒤집힌 카드의 내용은 알리지 않고, 한 장도 못 올리고 끝내면 기록하지 않는다", () => {
  const state = core.init("secret", "default");
  expect(view(state).tableau[6]).toEqual({ down: 6, up: state.tableau[6]!.up });
  expect(view(state)).toMatchObject({ stock: 24, wasteTop: null });
  expect(core.result(core.apply(state, "end"))).toEqual({ over: true, score: 0, failed: true });
});
