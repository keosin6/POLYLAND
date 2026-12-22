import { seedState, shuffle } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const LEVELS = { easy: { width: 4, pairs: 8 }, hard: { width: 6, pairs: 18 } } as const;
export type Level = keyof typeof LEVELS;

export interface MemoryState {
  level: Level;
  deck: number[];
  matched: number[];
  /** 지금 뒤집혀 있는, 아직 짝을 찾지 못한 카드. 둘이면 틀린 짝이며 다음에 뒤집을 때 덮는다. */
  open: number[];
  turns: number;
}
/** cards: 앞면이 보이는 카드의 그림 번호, 덮인 카드는 null */
export interface MemoryView { level: Level; cards: (number | null)[]; matched: number[]; open: number[]; turns: number; over: boolean }

export const memoryCore: GameCore<MemoryState, { card: number }> = {
  rulesetVersion: 1,
  init(seed, mode) {
    if (!Object.hasOwn(LEVELS, mode)) throw new Error("알 수 없는 난이도");
    const level = mode as Level;
    const faces = Array.from({ length: LEVELS[level].pairs * 2 }, (_, i) => Math.floor(i / 2));
    return { level, deck: shuffle(faces, seedState(seed)).items, matched: [], open: [], turns: 0 };
  },
  parseInput(raw) {
    const card = (raw as { card?: unknown } | null)?.card;
    if (!Number.isSafeInteger(card)) throw new Error("알 수 없는 입력");
    return { card: card as number };
  },
  apply(state, { card }) {
    const open = state.open.length === 2 ? [] : state.open;
    if (state.deck[card] === undefined || state.matched.includes(card) || open.includes(card)) throw new Error("뒤집을 수 없는 카드");
    if (!open.length) return { ...state, open: [card] };
    const pair = [open[0]!, card], hit = state.deck[pair[0]!] === state.deck[card];
    return { ...state, turns: state.turns + 1, open: hit ? [] : pair, matched: hit ? [...state.matched, ...pair] : state.matched };
  },
  result: ({ deck, matched, turns }) => ({ over: matched.length === deck.length, score: turns }),
  publicView(state): MemoryView {
    const seen = new Set([...state.matched, ...state.open]);
    return { level: state.level, cards: state.deck.map((face, i) => (seen.has(i) ? face : null)), matched: state.matched, open: state.open, turns: state.turns, over: this.result(state).over };
  },
};
