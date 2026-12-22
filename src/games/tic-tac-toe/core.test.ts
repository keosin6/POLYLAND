import { expect, it } from "vitest";
import { ROUNDS, ticTacToeCore as core, winLine } from "./core";

it("다섯 차례를 끝까지 두면 이긴 만큼 점수를 얻고, 상대는 가끔 실수한다", () => {
  let best = 0;
  for (let seed = 0; seed < 30; seed++) {
    let state = core.init(`s${seed}`, "default");
    while (!core.result(state).over) {
      if (state.ended) { state = core.apply(state, { next: true }); expect(state.board.split("x").length - 1).toBe(state.outcomes.length % 2); continue; }
      const free = [4, 0, 2, 6, 8, 1, 3, 5, 7].filter((c) => state.board[c] === ".");
      const win = free.find((c) => winLine(state.board.slice(0, c) + "o" + state.board.slice(c + 1)));
      const block = free.find((c) => winLine(state.board.slice(0, c) + "x" + state.board.slice(c + 1)));
      state = core.apply(state, { cell: win ?? block ?? free[0]! });
    }
    expect(state.outcomes).toHaveLength(ROUNDS);
    best = Math.max(best, core.result(state).score);
  }
  expect(best).toBeGreaterThan(6);
});

it("찬 칸, 판 밖의 칸, 끝나기 전의 다음 차례는 거부한다", () => {
  const state = core.apply(core.init("s", "default"), { cell: 4 });
  for (const input of [{ cell: 4 }, { cell: 9 }, { cell: -1 }, { next: true } as const]) expect(() => core.apply(state, input)).toThrow();
});
