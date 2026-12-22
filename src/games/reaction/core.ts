import { createRandom } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const ROUNDS = 5;
/** 이보다 빠르면 신호를 보고 누른 것이 아니라 미리 누른 것으로 본다. 국제 육상의 부정 출발 기준과 같다. */
export const FASTEST = 100;
export const SLOWEST = 3000;

export interface ReactionState {
  /** 판마다 불이 켜질 때까지 기다리는 시간. */
  delays: number[];
  times: number[];
}

export const reactionCore: GameCore<ReactionState, number> = {
  rulesetVersion: 1,
  init(seed) {
    const random = createRandom(seed);
    return { delays: Array.from({ length: ROUNDS }, () => 1400 + random.int(2600)), times: [] };
  },
  parseInput(raw) {
    if (typeof raw !== "number" || !Number.isSafeInteger(raw) || raw < FASTEST || raw > SLOWEST) throw new Error("범위를 벗어난 시간");
    return raw;
  },
  apply: (state, time) => ({ ...state, times: [...state.times, time] }),
  result: ({ times }) => ({ over: times.length >= ROUNDS, score: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0 }),
  minDurationMs: ({ delays, times }) => [...delays, ...times].reduce((a, b) => a + b, 0),
};
