import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const SIZE = 4;
const DIRECTIONS = ["up", "down", "left", "right"] as const;
export type Direction = (typeof DIRECTIONS)[number];
/** end는 막히기 전에 스스로 끝내는 입력. 그때까지의 점수가 기록된다. */
export type Input2048 = Direction | "end";

export interface State2048 { board: number[]; rng: number; score: number; moves: number; ended: boolean }
export interface Slide { from: number; to: number; merged: boolean }

/** 새 타일을 놓기 전까지의 이동. 화면은 slides로 타일이 어디로 가는지 그린다. */
export function slide(board: readonly number[], direction: Direction) {
  const next = Array<number>(SIZE * SIZE).fill(0);
  const slides: Slide[] = [];
  let gained = 0;
  for (let line = 0; line < SIZE; line++) {
    const cell = (i: number) => {
      const p = direction === "left" || direction === "up" ? i : SIZE - 1 - i;
      return direction === "left" || direction === "right" ? line * SIZE + p : p * SIZE + line;
    };
    let target = 0, open = 0;
    for (let i = 0; i < SIZE; i++) {
      const from = cell(i), value = board[from]!;
      if (!value) continue;
      if (open === value) {
        const to = cell(target - 1);
        next[to] = value * 2;
        gained += value * 2;
        slides.push({ from, to, merged: true });
        open = 0;
      } else {
        const to = cell(target++);
        next[to] = value;
        slides.push({ from, to, merged: false });
        open = value;
      }
    }
  }
  return { board: next, slides, gained, moved: slides.some((s) => s.from !== s.to) };
}

function spawn(board: number[], rng: number) {
  const empty = board.flatMap((v, i) => (v ? [] : [i]));
  const place = nextRandom(rng), kind = nextRandom(place.state);
  const next = [...board];
  next[empty[Math.floor(place.value * empty.length)]!] = kind.value < 0.9 ? 2 : 4;
  return { board: next, rng: kind.state };
}

export const core2048: GameCore<State2048, Input2048> = {
  rulesetVersion: 1,
  init(seed) {
    const first = spawn(Array<number>(SIZE * SIZE).fill(0), seedState(seed));
    return { ...spawn(first.board, first.rng), score: 0, moves: 0, ended: false };
  },
  parseInput(raw) {
    if (raw === "end" || DIRECTIONS.includes(raw as Direction)) return raw as Input2048;
    throw new Error("알 수 없는 입력");
  },
  apply(state, input) {
    if (input === "end") {
      if (!state.moves) throw new Error("움직인 적이 없는 판");
      return { ...state, ended: true };
    }
    const { board, gained, moved } = slide(state.board, input);
    if (!moved) throw new Error("움직이지 않는 방향");
    return { ...spawn(board, state.rng), score: state.score + gained, moves: state.moves + 1, ended: false };
  },
  result: ({ board, score, ended }) => ({ score, over: ended || !DIRECTIONS.some((d) => slide(board, d).moved) }),
  // 키를 누르고 있어도 한 수에 20ms보다 빠르기는 어렵다.
  minDurationMs: ({ moves }) => moves * 20,
};
