import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";
import { WORDS } from "./words";

export const TICK_MS = 100;
export const LIVES = 5;
export interface FallingWord { id: number; text: string; lane: number; born: number; life: number }
export interface TypingState { rng: number; ticks: number; nextAt: number; words: FallingWord[]; count: number; missed: number; strokes: number }

/** 두벌식으로 치는 횟수. 겹모음과 겹받침은 두 번, 쌍자음은 한 번으로 센다. */
export function strokesOf(text: string): number {
  let total = 0;
  for (const ch of text) {
    const code = ch.charCodeAt(0) - 0xac00;
    const vowel = Math.floor((code % 588) / 28), last = code % 28;
    total += 1 + ([9, 10, 11, 14, 15, 16, 19].includes(vowel) ? 2 : 1) + (last ? ([3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18].includes(last) ? 2 : 1) : 0);
  }
  return total;
}

export const typingCore: GameCore<TypingState, string> = {
  rulesetVersion: 1,
  init: (seed) => ({ rng: seedState(seed), ticks: 0, nextAt: 5, words: [], count: 0, missed: 0, strokes: 0 }),
  parseInput(raw) {
    if (typeof raw !== "string" || raw.length > 12) throw new Error("알 수 없는 입력");
    return raw;
  },
  apply(state, text) {
    // 같은 낱말이 여럿이면 바닥에 가까운 것부터 지운다.
    const hit = state.words.filter((w) => w.text === text).sort((a, b) => a.born + a.life - (b.born + b.life))[0];
    if (!hit) throw new Error("떨어지고 있지 않은 낱말");
    return { ...state, words: state.words.filter((w) => w !== hit), strokes: state.strokes + strokesOf(text) };
  },
  tick(old) {
    const ticks = old.ticks + 1, words = old.words.filter((w) => w.born + w.life > ticks);
    const state = { ...old, ticks, words, missed: old.missed + old.words.length - words.length };
    if (ticks < state.nextAt) return state;
    const word = nextRandom(state.rng), lane = nextRandom(word.state), last = words.at(-1)?.lane;
    const lanes = [0, 1, 2, 3].filter((l) => l !== last);
    return {
      ...state, rng: lane.state, count: state.count + 1, nextAt: ticks + Math.max(9, 24 - Math.floor(ticks / 80)),
      words: [...words, { id: state.count, text: WORDS[Math.floor(word.value * WORDS.length)]!, lane: lanes[Math.floor(lane.value * lanes.length)]!, born: ticks, life: Math.max(45, 105 - Math.floor(ticks / 25)) }],
    };
  },
  result: ({ missed, strokes }) => ({ over: missed >= LIVES, score: strokes, failed: missed >= LIVES && !strokes }),
  // 분당 1,500타보다 빠르면 사람이 친 것으로 보지 않는다.
  minDurationMs: ({ ticks, strokes }) => Math.max(ticks * TICK_MS * 0.95, strokes * 40),
};
