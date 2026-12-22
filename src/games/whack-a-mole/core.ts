import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const HOLES = 9;
export const TICK_MS = 50;
export const TOTAL_TICKS = 600;
export const POINTS = { mole: 10, gold: 30, cat: -20, miss: -5 } as const;
export type Critter = "mole" | "gold" | "cat";

export interface MoleState { rng: number; ticks: number; nextAt: number; up: { hole: number; kind: Critter; until: number }[]; score: number; hits: number }

export const whackCore: GameCore<MoleState, { hole: number }> = {
  rulesetVersion: 1,
  init: (seed) => ({ rng: seedState(seed), ticks: 0, nextAt: 6, up: [], score: 0, hits: 0 }),
  parseInput(raw) {
    const hole = (raw as { hole?: unknown } | null)?.hole;
    if (!Number.isSafeInteger(hole) || (hole as number) < 0 || (hole as number) >= HOLES) throw new Error("알 수 없는 구멍");
    return { hole: hole as number };
  },
  apply(state, { hole }) {
    const target = state.up.find((c) => c.hole === hole);
    return { ...state, up: state.up.filter((c) => c !== target), hits: state.hits + Number(!!target && target.kind !== "cat"), score: Math.max(0, state.score + POINTS[target?.kind ?? "miss"]) };
  },
  tick(old) {
    const ticks = old.ticks + 1, state = { ...old, ticks, up: old.up.filter((c) => c.until > ticks) };
    if (ticks < state.nextAt) return state;
    const place = nextRandom(state.rng), kind = nextRandom(place.state), pause = nextRandom(kind.state);
    const pace = ticks / TOTAL_TICKS, free = Array.from({ length: HOLES }, (_, i) => i).filter((i) => !state.up.some((c) => c.hole === i));
    // 뒤로 갈수록 자주 나오고 빨리 숨는다.
    return {
      ...state, rng: pause.state, nextAt: ticks + Math.round(13 - pace * 6 + pause.value * 5),
      up: [...state.up, { hole: free[Math.floor(place.value * free.length)]!, kind: kind.value < 0.1 ? "gold" : kind.value < 0.27 ? "cat" : "mole", until: ticks + Math.round(26 - pace * 12) }],
    };
  },
  result: ({ ticks, score }) => ({ over: ticks >= TOTAL_TICKS, score, failed: ticks >= TOTAL_TICKS && !score }),
  minDurationMs: ({ ticks }) => ticks * TICK_MS * 0.95,
};
