import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const TICK_MS = 50;
export const CASTS = 5;
/** 줄이 버티는 폭. 물고기가 이 안에 있어야 끌려온다. */
export const BAND = 30;
const BITE_TICKS = 18;

/** 뒤로 갈수록 크고 드물고 힘이 세다. */
export const FISH = [
  { name: "송사리", min: 6, max: 14, chance: 0.28, pull: 0.9 },
  { name: "붕어", min: 15, max: 30, chance: 0.32, pull: 1.3 },
  { name: "잉어", min: 32, max: 60, chance: 0.22, pull: 1.8 },
  { name: "메기", min: 50, max: 88, chance: 0.13, pull: 2.3 },
  { name: "달빛잉어", min: 90, max: 120, chance: 0.05, pull: 2.8 },
] as const;

export interface Catch { fish: number; size: number }
export interface FishingState {
  rng: number;
  phase: "idle" | "wait" | "bite" | "reel";
  /** 지금 단계에서 남은 틱. */
  timer: number;
  holding: boolean;
  /** 0(아래)~100(위). 줄의 위치는 band의 아래 끝이다. */
  band: number;
  speed: number;
  fishAt: number;
  target: number;
  hooked: Catch | null;
  progress: number;
  catches: (Catch | null)[];
  ticks: number;
}

const done = (s: FishingState, caught: Catch | null): FishingState => ({ ...s, phase: "idle", hooked: null, holding: false, catches: [...s.catches, caught] });

export const fishingCore: GameCore<FishingState, "down" | "up"> = {
  rulesetVersion: 1,
  init: (seed) => ({ rng: seedState(seed), phase: "idle", timer: 0, holding: false, band: 0, speed: 0, fishAt: 0, target: 0, hooked: null, progress: 0, catches: [], ticks: 0 }),
  parseInput(raw) {
    if (raw === "down" || raw === "up") return raw;
    throw new Error("알 수 없는 입력");
  },
  apply(state, input) {
    if (input === "up") return { ...state, holding: false };
    if (state.phase === "idle") {
      const r = nextRandom(state.rng);
      return { ...state, rng: r.state, phase: "wait", timer: 30 + Math.floor(r.value * 90) };
    }
    // 입질 전에 당기면 헛챈 것으로 한 번을 쓴다. 그러지 않으면 좋은 물고기가 나올 때까지 다시 던질 수 있다.
    if (state.phase === "wait") return done(state, null);
    if (state.phase === "reel") return { ...state, holding: true };
    const kind = nextRandom(state.rng), size = nextRandom(kind.state);
    let fish = 0;
    for (let left = kind.value; fish < FISH.length - 1 && left >= FISH[fish]!.chance; fish++) left -= FISH[fish]!.chance;
    const { min, max } = FISH[fish]!;
    return { ...state, rng: size.state, phase: "reel", holding: true, band: 20, speed: 0, fishAt: 35, target: 50, progress: 35, timer: 0, hooked: { fish, size: min + Math.floor(size.value * (max - min + 1)) } };
  },
  tick(old) {
    const state = { ...old, ticks: old.ticks + 1, timer: old.timer - 1 };
    if (state.phase === "idle") return { ...state, timer: 0 };
    if (state.phase !== "reel") {
      if (state.timer > 0) return state;
      return state.phase === "wait" ? { ...state, phase: "bite", timer: BITE_TICKS } : done(state, null);
    }
    const { pull } = FISH[state.hooked!.fish]!;
    if (state.timer <= 0) {
      const to = nextRandom(state.rng), wait = nextRandom(to.state);
      state.rng = wait.state;
      state.target = to.value * 94 + 3;
      state.timer = 14 + Math.floor(wait.value * 26);
    }
    const gap = state.target - state.fishAt;
    state.fishAt += Math.max(-pull, Math.min(pull, gap * 0.12));
    state.speed = Math.max(-4, Math.min(4, (state.speed + (state.holding ? 0.45 : -0.45)) * 0.94));
    state.band += state.speed;
    if (state.band < 0 || state.band > 100 - BAND) {
      state.band = Math.max(0, Math.min(100 - BAND, state.band));
      state.speed = 0;
    }
    const inside = state.fishAt >= state.band && state.fishAt <= state.band + BAND;
    state.progress += inside ? 1 : -0.7;
    if (state.progress >= 100) return done(state, state.hooked);
    return state.progress <= 0 ? done(state, null) : state;
  },
  result({ catches }) {
    const over = catches.length >= CASTS, score = catches.reduce((sum, c) => sum + (c?.size ?? 0), 0);
    return { over, score, failed: over && !score };
  },
  minDurationMs: ({ ticks }) => ticks * TICK_MS * 0.95,
};
