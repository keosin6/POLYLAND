import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const TICK_MS = 1000 / 60;
export const WIDTH = 320;
export const HEIGHT = 150;
export const GROUND = 122;
export const RUNNER_X = 46;
const RUNNER = { w: 12, stand: 33, duck: 17 };
const GRAVITY = 0.42;
const JUMP = 6.6;

/** 땅에 놓인 것은 뛰어넘고, 매달린 간판은 숙여서 지난다. */
export const OBSTACLES = {
  crate: { w: 16, h: 16, y: 0 },
  barrels: { w: 30, h: 18, y: 0 },
  post: { w: 12, h: 28, y: 0 },
  sign: { w: 30, h: 60, y: 23 },
} as const;
export type ObstacleKind = keyof typeof OBSTACLES;
const KINDS = Object.keys(OBSTACLES) as ObstacleKind[];

export interface RunState {
  rng: number;
  /** 지금까지 달린 거리(점). */
  dist: number;
  /** 땅에서 떨어진 높이와 위로 향하는 속도. */
  height: number;
  rise: number;
  ducking: boolean;
  obstacles: { kind: ObstacleKind; at: number }[];
  ticks: number;
  hit: boolean;
}
export type RunInput = "jump" | "duckOn" | "duckOff";

export const speedOf = (dist: number) => Math.min(7.5, 3.2 + dist / 9000);

function spawn(state: Pick<RunState, "rng" | "obstacles" | "dist">) {
  const last = state.obstacles.at(-1)?.at ?? 0;
  const gap = nextRandom(state.rng), kind = nextRandom(gap.state), speed = speedOf(last);
  // 처음 얼마 동안은 뛰어넘는 장애물만 나온다.
  const pool = last < 3000 ? KINDS.slice(0, 2) : KINDS;
  const at = Math.max(last, WIDTH + 100) + speed * (52 + gap.value * 46);
  return { rng: kind.state, obstacles: [...state.obstacles, { kind: pool[Math.floor(kind.value * pool.length)]!, at }] };
}

const collides = (s: RunState) => s.obstacles.some(({ kind, at }) => {
  const o = OBSTACLES[kind], x = at - s.dist;
  // 그림보다 조금 좁게 부딪힌다. 스친 것처럼 보이는데 걸리면 억울하다.
  if (x + o.w - 3 <= RUNNER_X || x + 3 >= RUNNER_X + RUNNER.w) return false;
  const top = s.height + (s.ducking && s.height === 0 ? RUNNER.duck : RUNNER.stand);
  return s.height < o.y + o.h - 2 && top > o.y + 2;
});

export const endlessRunCore: GameCore<RunState, RunInput> = {
  rulesetVersion: 1,
  init(seed) {
    let base: Pick<RunState, "rng" | "obstacles" | "dist"> = { rng: seedState(seed), obstacles: [], dist: 0 };
    for (let i = 0; i < 4; i++) base = { ...base, ...spawn(base) };
    return { ...base, height: 0, rise: 0, ducking: false, ticks: 0, hit: false };
  },
  parseInput(raw) {
    if (raw === "jump" || raw === "duckOn" || raw === "duckOff") return raw;
    throw new Error("알 수 없는 입력");
  },
  apply(state, input) {
    if (input !== "jump") return { ...state, ducking: input === "duckOn" };
    if (state.height > 0) throw new Error("이미 떠 있음");
    return { ...state, rise: JUMP, height: 0.01, ducking: false };
  },
  tick(old) {
    const dist = old.dist + speedOf(old.dist);
    let { height, rise } = old;
    if (height > 0) {
      // 공중에서 숙이면 빨리 내려온다.
      rise -= old.ducking ? GRAVITY * 3 : GRAVITY;
      height = Math.max(0, height + rise);
      if (!height) rise = 0;
    }
    let state: RunState = { ...old, dist, height, rise, ticks: old.ticks + 1 };
    if (state.obstacles[0]!.at + 40 < dist) state = { ...state, ...spawn({ ...state, obstacles: state.obstacles.slice(1) }) };
    return collides(state) ? { ...state, hit: true } : state;
  },
  result: ({ hit, dist }) => ({ over: hit, score: Math.floor(dist / 32) }),
  minDurationMs: ({ ticks }) => ticks * TICK_MS * 0.95,
};
