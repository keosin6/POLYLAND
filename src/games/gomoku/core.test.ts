import { expect, it } from "vitest";
import { fiveThrough, gomokuCore as core, SIZE, worth, type GomokuState } from "./core";

const boardOf = (stones: Record<string, "b" | "w">) => Array.from({ length: SIZE * SIZE }, (_, i) => stones[`${i % SIZE},${Math.floor(i / SIZE)}`] ?? ".").join("");
const cell = (x: number, y: number) => y * SIZE + x;
const state = (stones: Record<string, "b" | "w">, level: "easy" | "hard" = "hard"): GomokuState => ({ level, rng: 1, board: boardOf(stones), last: null, winner: null });

it("가로, 세로, 대각선 다섯을 찾고 판 가장자리에서 이어 붙이지 않는다", () => {
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) {
    const stones = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`${5 + dx * i},${7 + dy * i}`, "b" as const]));
    expect(fiveThrough(boardOf(stones), cell(5 + dx * 2, 7 + dy * 2))).toHaveLength(5);
  }
  expect(fiveThrough(boardOf({ "13,0": "b", "14,0": "b", "0,1": "b", "1,1": "b", "2,1": "b" }), cell(14, 0))).toEqual([]);
});

it("다섯을 만들면 이기고, 놓은 돌의 수가 기록이다", () => {
  const won = core.apply(state({ "3,3": "b", "4,3": "b", "5,3": "b", "6,3": "b" }), { cell: cell(7, 3) });
  expect(core.result(won)).toEqual({ over: true, score: 5, failed: false });
});

it("상대는 이길 수 있으면 이기고, 아니면 넷과 열린 셋을 막는다", () => {
  const winning = core.apply(state({ "3,3": "w", "4,3": "w", "5,3": "w", "6,3": "w", "0,0": "b", "2,3": "b", "9,9": "b" }), { cell: cell(9, 10) });
  expect(winning.winner).toBe("w");
  expect(core.result(winning)).toMatchObject({ over: true, failed: true });
  for (const level of ["easy", "hard"] as const) {
    const blocked = core.apply(state({ "2,3": "w", "3,3": "b", "4,3": "b", "5,3": "b", "9,9": "w" }, level), { cell: cell(6, 3) });
    expect(blocked.last, level).toBe(cell(7, 3));
  }
  const three = core.apply(state({ "6,7": "b", "7,7": "b", "1,1": "w", "13,2": "w" }), { cell: cell(8, 7) });
  expect([cell(5, 7), cell(9, 7), cell(4, 7), cell(10, 7)]).toContain(three.last);
});

it("먼저 두는 단순한 상대와 끝까지 두어도 규칙이 깨지지 않는다", () => {
  for (const level of ["easy", "hard"] as const) {
    let s = core.init("full", level);
    while (!core.result(s).over) {
      const free = [...s.board].flatMap((c, i) => (c === "." ? [i] : []));
      s = core.apply(s, { cell: free.reduce((a, b) => (worth(s.board, b, "b") > worth(s.board, a, "b") ? b : a)) });
      const count = (x: string) => s.board.split(x).length - 1;
      if (!s.winner) expect(count("b")).toBe(count("w"));
    }
  }
});
