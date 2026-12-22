import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const SIZE = 17;
const STEP = { up: -SIZE, down: SIZE, left: -1, right: 1 } as const;
export type Direction = keyof typeof STEP;
const OPPOSITE: Record<Direction, Direction> = { up: "down", down: "up", left: "right", right: "left" };

export interface SnakeState {
  rng: number;
  /** 머리부터 꼬리까지의 칸. */
  body: number[];
  dir: Direction;
  /** 아직 돌지 않은 방향. 빠르게 두 번 꺾을 수 있게 둘까지 기억한다. */
  turns: Direction[];
  food: number;
  score: number;
  ms: number;
  dead: boolean;
}

function placeFood(body: readonly number[], rng: number) {
  const r = nextRandom(rng), taken = new Set(body);
  const free = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((i) => !taken.has(i));
  return { food: free[Math.floor(r.value * free.length)] ?? -1, rng: r.state };
}

/** 한 칸 움직이는 데 걸리는 시간. 길어질수록 빨라진다. */
export const stepMs = (s: SnakeState) => Math.max(75, 160 - s.body.length * 2);

export const snakeCore: GameCore<SnakeState, Direction> = {
  rulesetVersion: 1,
  init(seed) {
    const mid = Math.floor(SIZE / 2) * SIZE + 5, body = [mid, mid - 1, mid - 2];
    return { body, ...placeFood(body, seedState(seed)), dir: "right", turns: [], score: 0, ms: 0, dead: false };
  },
  parseInput(raw) {
    if (typeof raw === "string" && Object.hasOwn(STEP, raw)) return raw as Direction;
    throw new Error("알 수 없는 입력");
  },
  apply(state, turn) {
    const last = state.turns.at(-1) ?? state.dir;
    if (state.turns.length >= 2 || turn === last || turn === OPPOSITE[last]) throw new Error("돌 수 없는 방향");
    return { ...state, turns: [...state.turns, turn] };
  },
  tick(state) {
    const dir = state.turns[0] ?? state.dir, head = state.body[0]!, next = head + STEP[dir];
    const moved = { ...state, dir, turns: state.turns.slice(1), ms: state.ms + stepMs(state) };
    const wall = next < 0 || next >= SIZE * SIZE || ((dir === "left" || dir === "right") && Math.floor(next / SIZE) !== Math.floor(head / SIZE));
    const eating = next === state.food;
    // 먹지 않으면 꼬리가 비켜나므로 꼬리 자리로는 들어갈 수 있다.
    if (wall || (eating ? state.body : state.body.slice(0, -1)).includes(next)) return { ...moved, dead: true };
    if (!eating) return { ...moved, body: [next, ...state.body.slice(0, -1)] };
    const body = [next, ...state.body];
    return { ...moved, body, score: state.score + 10, ...placeFood(body, state.rng) };
  },
  result: ({ dead, food, score }) => ({ over: dead || food < 0, score, failed: dead && !score }),
  minDurationMs: ({ ms }) => ms * 0.95,
};
