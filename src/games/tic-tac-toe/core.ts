import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const ROUNDS = 5;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]] as const;
/** 상대가 가장 좋은 수 대신 아무 데나 둘 확률. 완벽하게 두면 이길 수 없다. */
const SLIP = 0.3;
const POINTS = { win: 3, draw: 1, lose: 0 } as const;
export type Outcome = keyof typeof POINTS;

/** 사람은 o, 상대는 x. */
export interface TicTacToeState { rng: number; board: string; outcomes: Outcome[]; ended: boolean }
export type TicTacToeInput = { cell: number } | { next: true };
export interface TicTacToeView { board: string; round: number; outcomes: Outcome[]; line: number[] | null; ended: boolean; over: boolean; score: number }

export const winLine = (board: string) => LINES.find(([a, b, c]) => board[a] !== "." && board[a] === board[b] && board[a] === board[c]) ?? null;
const place = (board: string, cell: number, mark: string) => board.slice(0, cell) + mark + board.slice(cell + 1);
const empty = (board: string) => [...board].flatMap((c, i) => (c === "." ? [i] : []));

/** x가 보기에 좋은 정도. 빨리 이기고 늦게 지는 쪽을 고른다. */
function rate(board: string, turn: "x" | "o"): number {
  const line = winLine(board), cells = empty(board);
  if (line) return board[line[0]] === "x" ? 1 + cells.length : -1 - cells.length;
  if (!cells.length) return 0;
  const values = cells.map((c) => rate(place(board, c, turn), turn === "x" ? "o" : "x"));
  return turn === "x" ? Math.max(...values) : Math.min(...values);
}

function reply(board: string, rng: number) {
  const slip = nextRandom(rng), pick = nextRandom(slip.state), cells = empty(board);
  let choices = cells;
  // 빈 판의 첫 수는 어디에 두어도 비긴다. 계산하지 않고 고른다.
  if (cells.length < 9 && slip.value >= SLIP) {
    const values = cells.map((c) => rate(place(board, c, "x"), "o")), best = Math.max(...values);
    choices = cells.filter((_, i) => values[i] === best);
  }
  return { board: place(board, choices[Math.floor(pick.value * choices.length)]!, "x"), rng: pick.state };
}

const outcomeOf = (board: string): Outcome | null => {
  const line = winLine(board);
  return line ? (board[line[0]] === "o" ? "win" : "lose") : empty(board).length ? null : "draw";
};

export const ticTacToeCore: GameCore<TicTacToeState, TicTacToeInput> = {
  rulesetVersion: 1,
  init: (seed) => ({ rng: seedState(seed), board: ".........", outcomes: [], ended: false }),
  parseInput(raw) {
    const input = raw as { cell?: unknown; next?: unknown } | null;
    if (input?.next === true) return { next: true };
    if (Number.isSafeInteger(input?.cell)) return { cell: input!.cell as number };
    throw new Error("알 수 없는 입력");
  },
  apply(state, input) {
    if ("next" in input) {
      if (!state.ended) throw new Error("아직 끝나지 않은 차례");
      const fresh = { ...state, board: ".........", ended: false };
      // 짝수 번째 차례는 상대가 먼저 둔다.
      return state.outcomes.length % 2 ? { ...fresh, ...reply(fresh.board, state.rng) } : fresh;
    }
    if (state.ended || state.board[input.cell] !== ".") throw new Error("둘 수 없는 칸");
    let next = { ...state, board: place(state.board, input.cell, "o") };
    if (!outcomeOf(next.board)) next = { ...next, ...reply(next.board, next.rng) };
    const outcome = outcomeOf(next.board);
    return outcome ? { ...next, ended: true, outcomes: [...next.outcomes, outcome] } : next;
  },
  result({ outcomes }) {
    const over = outcomes.length >= ROUNDS, score = outcomes.reduce((sum, o) => sum + POINTS[o], 0);
    return { over, score, failed: over && !score };
  },
  publicView(state): TicTacToeView {
    const line = winLine(state.board);
    return { board: state.board, round: state.outcomes.length + (state.ended ? 0 : 1), outcomes: state.outcomes, line: line && [...line], ended: state.ended, ...this.result(state) };
  },
};
