import { seedState, shuffle } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

/** 처음에 보여 주는 숫자의 수. 답이 하나로 정해지는 만큼만 지우므로 실제로는 조금 더 많을 수 있다. */
export const LEVELS = { easy: 42, normal: 34, hard: 28 } as const;
export type Level = keyof typeof LEVELS;

export interface SudokuState { level: Level; puzzle: string; solution: string; started: boolean; misses: number; solved: boolean }
/** 문제는 시작 입력을 받은 뒤에 보여 준다. 그래야 미리 풀어 두고 시간을 줄일 수 없다. */
export type SudokuInput = { start: true } | { grid: string };
export interface SudokuView { level: Level; puzzle: string | null; misses: number; solved: boolean }

/** 칸마다 같은 줄, 같은 열, 같은 상자에 있는 다른 칸. */
export const PEERS: readonly (readonly number[])[] = Array.from({ length: 81 }, (_, i) => {
  const r = Math.floor(i / 9), c = i % 9;
  return Array.from({ length: 81 }, (_, j) => j).filter((j) => {
    const r2 = Math.floor(j / 9), c2 = j % 9;
    return j !== i && (r === r2 || c === c2 || (Math.floor(r / 3) === Math.floor(r2 / 3) && Math.floor(c / 3) === Math.floor(c2 / 3)));
  });
});

/** 답의 수를 limit까지만 센다. 0은 빈칸. */
export function countSolutions(grid: number[], limit = 2): number {
  let target = -1, options = 0, fewest = 10;
  for (let i = 0; i < 81 && fewest > 1; i++) {
    if (grid[i]) continue;
    let used = 0;
    for (const p of PEERS[i]!) used |= 1 << grid[p]!;
    const free = ~used & 0b1111111110;
    let n = 0;
    for (let bits = free; bits; bits &= bits - 1) n++;
    if (n < fewest) { fewest = n; target = i; options = free; }
  }
  if (target < 0) return 1;
  let found = 0;
  for (let digit = 1; digit <= 9 && found < limit; digit++) {
    if (!(options & (1 << digit))) continue;
    grid[target] = digit;
    found += countSolutions(grid, limit - found);
  }
  grid[target] = 0;
  return found;
}

function generate(level: Level, seed: number) {
  let rng = seed;
  const mix = <T,>(items: readonly T[]) => { const s = shuffle(items, rng); rng = s.rng; return s.items; };
  const lines = () => mix([0, 1, 2]).flatMap((band) => mix([0, 1, 2]).map((i) => band * 3 + i));
  const digits = mix([1, 2, 3, 4, 5, 6, 7, 8, 9]), rows = lines(), cols = lines();
  const solution = rows.flatMap((r) => cols.map((c) => digits[(r * 3 + Math.floor(r / 3) + c) % 9]!));
  const puzzle = [...solution];
  let left = 81;
  for (const cell of mix(Array.from({ length: 81 }, (_, i) => i))) {
    if (left <= LEVELS[level]) break;
    puzzle[cell] = 0;
    if (countSolutions([...puzzle]) === 1) left--;
    else puzzle[cell] = solution[cell]!;
  }
  return { puzzle: puzzle.join(""), solution: solution.join("") };
}

export const sudokuCore: GameCore<SudokuState, SudokuInput> = {
  rulesetVersion: 1,
  init(seed, mode) {
    if (!Object.hasOwn(LEVELS, mode)) throw new Error("알 수 없는 난이도");
    return { level: mode as Level, ...generate(mode as Level, seedState(seed)), started: false, misses: 0, solved: false };
  },
  parseInput(raw) {
    const input = raw as { start?: unknown; grid?: unknown } | null;
    if (input?.start === true) return { start: true };
    if (typeof input?.grid === "string" && /^[1-9]{81}$/.test(input.grid)) return { grid: input.grid };
    throw new Error("알 수 없는 입력");
  },
  apply(state, input) {
    if ("start" in input) {
      if (state.started) throw new Error("이미 시작한 판");
      return { ...state, started: true };
    }
    if (!state.started || [...state.puzzle].some((c, i) => c !== "0" && c !== input.grid[i])) throw new Error("문제와 맞지 않는 답");
    return input.grid === state.solution ? { ...state, solved: true } : { ...state, misses: state.misses + 1 };
  },
  result: ({ solved }) => ({ over: solved, score: 0 }),
  publicView: ({ level, puzzle, started, misses, solved }): SudokuView => ({ level, puzzle: started ? puzzle : null, misses, solved }),
};
