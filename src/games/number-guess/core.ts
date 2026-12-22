import { seedState, shuffle } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const LEVELS = { easy: { length: 3, tries: 10 }, hard: { length: 4, tries: 12 } } as const;
export type Level = keyof typeof LEVELS;
export interface Guess { digits: string; strikes: number; balls: number }
export interface GuessState { level: Level; answer: string; guesses: Guess[] }
export interface GuessView { level: Level; guesses: Guess[]; over: boolean; won: boolean; answer: string | null }

/** 자리까지 맞으면 스트라이크, 숫자만 있으면 볼. */
export function judge(answer: string, digits: string) {
  const strikes = [...digits].filter((d, i) => answer[i] === d).length;
  return { strikes, balls: [...digits].filter((d) => answer.includes(d)).length - strikes };
}

export const isGuess = (digits: string, level: Level) => new RegExp(`^\\d{${LEVELS[level].length}}$`).test(digits) && new Set(digits).size === digits.length;
const won = (s: GuessState) => s.guesses.at(-1)?.digits === s.answer;

export const numberGuessCore: GameCore<GuessState, { digits: string }> = {
  rulesetVersion: 1,
  init(seed, mode) {
    if (!Object.hasOwn(LEVELS, mode)) throw new Error("알 수 없는 난이도");
    const level = mode as Level;
    return { level, answer: shuffle([..."0123456789"], seedState(seed)).items.slice(0, LEVELS[level].length).join(""), guesses: [] };
  },
  parseInput(raw) {
    const digits = (raw as { digits?: unknown } | null)?.digits;
    if (typeof digits !== "string") throw new Error("알 수 없는 입력");
    return { digits };
  },
  apply(state, { digits }) {
    if (!isGuess(digits, state.level)) throw new Error("서로 다른 숫자여야 한다");
    return { ...state, guesses: [...state.guesses, { digits, ...judge(state.answer, digits) }] };
  },
  result(state) {
    const over = won(state) || state.guesses.length >= LEVELS[state.level].tries;
    return { over, score: state.guesses.length, failed: over && !won(state) };
  },
  publicView(state): GuessView {
    const { over } = this.result(state);
    return { level: state.level, guesses: state.guesses, over, won: won(state), answer: over ? state.answer : null };
  },
};
