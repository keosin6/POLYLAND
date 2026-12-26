import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const SIZE = 15;
const CELLS = SIZE * SIZE;
const DIRECTIONS = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
export type Level = "easy" | "hard";

/** 사람은 흑(b), 상대는 백(w). */
export interface GomokuState { level: Level; rng: number; board: string; last: number | null; winner: "b" | "w" | "draw" | null }
export interface GomokuView { board: string; last: number | null; winner: GomokuState["winner"]; line: number[]; stones: number }

const at = (x: number, y: number) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : y * SIZE + x);
export const place = (board: string, cell: number, stone: string) => board.slice(0, cell) + stone + board.slice(cell + 1);

/** 이 칸을 지나 다섯 이상 이어진 돌. 없으면 빈 배열. */
export function fiveThrough(board: string, cell: number): number[] {
  const stone = board[cell], x = cell % SIZE, y = Math.floor(cell / SIZE);
  if (stone === undefined || stone === ".") return [];
  for (const [dx, dy] of DIRECTIONS) {
    const line = [cell];
    for (const s of [1, -1]) for (let i = s; ; i += s) {
      const next = at(x + dx * i, y + dy * i);
      if (next < 0 || board[next] !== stone) break;
      line.push(next);
    }
    if (line.length >= 5) return line;
  }
  return [];
}

// [이 칸을 포함해 이어질 수 있는 돌의 수][그런 다섯 칸 창의 수(최대 3)]
const WORTH = [[0, 0, 0, 0], [0, 1, 2, 4], [0, 20, 60, 160], [0, 400, 3000, 8000], [0, 12_000, 100_000, 100_000], [0, 2_000_000, 2_000_000, 2_000_000]] as const;

/** 빈칸에 stone을 두었을 때의 값. 다섯 칸 창마다 상대 돌이 없는 줄만 센다. */
export function worth(board: string, cell: number, stone: string): number {
  const x = cell % SIZE, y = Math.floor(cell / SIZE);
  let total = 0, threats = 0;
  for (const [dx, dy] of DIRECTIONS) {
    let best = 0, windows = 0;
    for (let start = -4; start <= 0; start++) {
      let count = 0;
      for (let i = start; i < start + 5; i++) {
        const c = i === 0 ? stone : board[at(x + dx * i, y + dy * i)];
        if (c === stone) count++;
        else if (c !== ".") { count = -1; break; }
      }
      if (count > best) { best = count; windows = 1; } else if (count === best && count > 0) windows++;
    }
    const value = WORTH[best]![Math.min(3, windows)]!;
    if (value >= 8000) threats++;
    total += value;
  }
  // 사삼, 삼삼처럼 두 곳을 한 번에 막을 수 없는 자리
  return threats > 1 ? total + 50_000 : total;
}

/** 돌에서 두 칸 안쪽의 빈칸만 살핀다. */
export function candidates(board: string): number[] {
  const near = new Set<number>();
  for (let i = 0; i < CELLS; i++) {
    if (board[i] === ".") continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const c = at((i % SIZE) + dx, Math.floor(i / SIZE) + dy);
      if (c >= 0 && board[c] === ".") near.add(c);
    }
  }
  return [...near].sort((a, b) => a - b);
}

function reply({ board, level, rng }: GomokuState) {
  const defence = level === "hard" ? 0.9 : 0.45;
  let ranked = candidates(board).map((cell) => ({ cell, value: worth(board, cell, "w") + defence * worth(board, cell, "b") })).sort((a, b) => b.value - a.value || a.cell - b.cell);
  if (level === "hard" && ranked[0]!.value < 1_000_000) {
    // 상대의 가장 좋은 다음 수까지 내다본다.
    ranked = ranked.slice(0, 10).map(({ cell, value }) => {
      const after = place(board, cell, "w");
      return { cell, value: value - 0.8 * Math.max(...candidates(after).map((c) => worth(after, c, "b"))) };
    }).sort((a, b) => b.value - a.value || a.cell - b.cell);
  }
  const loose = level === "easy" && ranked[0]!.value < 100_000;
  const best = ranked[0]!.value, r = nextRandom(rng);
  const choices = loose ? ranked.slice(0, 5) : ranked.filter((c) => c.value === best);
  return { cell: choices[Math.floor(r.value * choices.length)]!.cell, rng: r.state };
}

const stonesOf = (board: string) => board.split("b").length - 1;

export const gomokuCore: GameCore<GomokuState, { cell: number }> = {
  rulesetVersion: 1,
  init(seed, mode) {
    if (mode !== "easy" && mode !== "hard") throw new Error("알 수 없는 난이도");
    return { level: mode, rng: seedState(seed), board: ".".repeat(CELLS), last: null, winner: null };
  },
  parseInput(raw) {
    const cell = (raw as { cell?: unknown } | null)?.cell;
    if (!Number.isSafeInteger(cell)) throw new Error("알 수 없는 입력");
    return { cell: cell as number };
  },
  apply(state, { cell }) {
    if (state.board[cell] !== ".") throw new Error("둘 수 없는 칸");
    const mine = place(state.board, cell, "b");
    if (fiveThrough(mine, cell).length) return { ...state, board: mine, last: cell, winner: "b" };
    if (!mine.includes(".")) return { ...state, board: mine, last: cell, winner: "draw" };
    const move = reply({ ...state, board: mine }), board = place(mine, move.cell, "w");
    return { ...state, board, rng: move.rng, last: move.cell, winner: fiveThrough(board, move.cell).length ? "w" : null };
  },
  result: ({ board, winner }) => ({ over: winner !== null, score: stonesOf(board), failed: winner !== null && winner !== "b" }),
  publicView: ({ board, last, winner }): GomokuView => ({ board, last, winner, line: winner && last !== null ? fiveThrough(board, last) : [], stones: stonesOf(board) }),
};
