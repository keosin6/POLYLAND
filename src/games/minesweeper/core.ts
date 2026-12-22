import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const LEVELS = {
  easy: { width: 9, height: 9, mines: 10 },
  normal: { width: 16, height: 16, mines: 40 },
  hard: { width: 30, height: 16, mines: 99 },
} as const;
export type Level = keyof typeof LEVELS;

export interface MineState {
  level: Level;
  rng: number;
  /** 첫 칸을 연 뒤에 정한다. 그래서 첫 칸은 언제나 안전하다. */
  mines: number[] | null;
  /** 칸마다 "1"이면 열림. */
  open: string;
  exploded: number | null;
}

/** 여러 칸은 숫자 둘레를 한 번에 열 때 쓴다. 깃발은 점수와 상관없어 화면에만 둔다. */
export interface MineInput { cells: number[] }

export interface MineView {
  level: Level;
  /** 칸마다 한 글자: # 닫힘, 0~8 둘레의 지뢰 수, * 지뢰, ! 밟은 지뢰 */
  cells: string;
  over: boolean;
  won: boolean;
}

export function neighbors(cell: number, { width, height }: { width: number; height: number }): number[] {
  const x = cell % width, y = Math.floor(cell / width), result: number[] = [];
  for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
    for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) if (nx !== x || ny !== y) result.push(ny * width + nx);
  }
  return result;
}

function layMines(level: Level, first: number, seed: number) {
  const size = LEVELS[level];
  const safe = new Set([first, ...neighbors(first, size)]);
  const spots = Array.from({ length: size.width * size.height }, (_, i) => i).filter((i) => !safe.has(i));
  let rng = seed;
  for (let i = 0; i < size.mines; i++) {
    const r = nextRandom(rng);
    rng = r.state;
    const j = i + Math.floor(r.value * (spots.length - i));
    [spots[i], spots[j]] = [spots[j]!, spots[i]!];
  }
  return { mines: spots.slice(0, size.mines).sort((a, b) => a - b), rng };
}

const isWon = (s: MineState) => s.exploded === null && s.open.split("0").length - 1 === LEVELS[s.level].mines;

export const minesweeperCore: GameCore<MineState, MineInput> = {
  rulesetVersion: 1,
  init(seed, mode) {
    if (!Object.hasOwn(LEVELS, mode)) throw new Error("알 수 없는 난이도");
    const level = mode as Level;
    return { level, rng: seedState(seed), mines: null, open: "0".repeat(LEVELS[level].width * LEVELS[level].height), exploded: null };
  },
  parseInput(raw) {
    const cells = (raw as MineInput | null)?.cells;
    if (!Array.isArray(cells) || !cells.length || cells.length > 8 || !cells.every((c) => Number.isSafeInteger(c) && c >= 0)) throw new Error("알 수 없는 입력");
    return { cells };
  },
  apply(state, { cells }) {
    const size = LEVELS[state.level];
    if (cells.some((c) => c >= state.open.length)) throw new Error("판 밖의 칸");
    const { mines, rng } = state.mines ? { mines: state.mines, rng: state.rng } : layMines(state.level, cells[0]!, state.rng);
    const mined = new Set(mines), open = [...state.open];
    let exploded: number | null = null;
    const queue = [...cells];
    while (queue.length) {
      const cell = queue.pop()!;
      if (open[cell] === "1") continue;
      if (mined.has(cell)) { exploded ??= cell; continue; }
      open[cell] = "1";
      const around = neighbors(cell, size);
      if (!around.some((n) => mined.has(n))) queue.push(...around);
    }
    return { ...state, mines, rng, open: open.join(""), exploded };
  },
  result(state) {
    const lost = state.exploded !== null;
    return { over: lost || isWon(state), score: 0, failed: lost };
  },
  publicView(state): MineView {
    const { over } = this.result(state);
    const mined = new Set(state.mines), size = LEVELS[state.level];
    const cells = [...state.open].map((open, i) => {
      if (open === "1") return String(neighbors(i, size).filter((n) => mined.has(n)).length);
      if (!over || !mined.has(i)) return "#";
      return i === state.exploded ? "!" : "*";
    });
    return { level: state.level, cells: cells.join(""), over, won: isWon(state) };
  },
};
