import { seedState, shuffle } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

/** 카드는 0~51. 무늬 순서는 스페이드, 하트, 다이아몬드, 클로버. */
export const suitOf = (card: number) => Math.floor(card / 13);
export const rankOf = (card: number) => card % 13;
export const isRed = (card: number) => suitOf(card) === 1 || suitOf(card) === 2;

export interface Pile { down: number[]; up: number[] }
export interface SolitaireState { stock: number[]; waste: number[]; foundations: number[]; tableau: Pile[]; moves: number; ended: boolean }

/** 버린 더미(w), 완성 칸(f0~f3), 세로줄(0~6) */
export type Source = "w" | `f${0 | 1 | 2 | 3}` | number;
export type Target = "f" | number;
export type SolitaireInput = "draw" | "finish" | "end" | { from: Source; to: Target; n: number };
export interface SolitaireView {
  stock: number;
  waste: number;
  wasteTop: number | null;
  /** 무늬마다 쌓인 장수. */
  foundations: number[];
  tableau: { down: number; up: number[] }[];
  moves: number;
  score: number;
  won: boolean;
  over: boolean;
}

const isColumn = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) < 7;

/** 옮기려는 카드 묶음. 옮길 수 없는 위치면 null. */
export function cardsAt(view: SolitaireView, from: Source, n = 1): number[] | null {
  if (from === "w") return n === 1 && view.wasteTop !== null ? [view.wasteTop] : null;
  if (typeof from === "string") {
    const suit = Number(from[1]), count = view.foundations[suit]!;
    return n === 1 && count ? [suit * 13 + count - 1] : null;
  }
  const up = view.tableau[from]!.up;
  return n >= 1 && n <= up.length ? up.slice(-n) : null;
}

/** 화면과 서버가 함께 쓰는 규칙 판정. 공개된 정보만으로 정해진다. */
export function isLegal(view: SolitaireView, input: SolitaireInput): boolean {
  if (view.over) return false;
  if (input === "end") return true;
  if (input === "draw") return view.stock + view.waste > 0;
  if (input === "finish") return view.tableau.every((p) => !p.down);
  const cards = cardsAt(view, input.from, input.n), first = cards?.[0];
  if (first === undefined || input.from === input.to) return false;
  // 완성 칸에서 온 카드는 언제나 장수보다 순위가 낮아 완성 칸으로 다시 갈 수 없다.
  if (input.to === "f") return cards!.length === 1 && view.foundations[suitOf(first)] === rankOf(first);
  const onto = view.tableau[input.to]!.up.at(-1);
  return onto === undefined ? rankOf(first) === 12 : rankOf(onto) === rankOf(first) + 1 && isRed(onto) !== isRed(first);
}

const placed = (s: { foundations: number[] }) => s.foundations.reduce((a, b) => a + b, 0);
/** 완성 칸의 카드 한 장에 10점. 모두 올리면 적게 움직일수록 큰 덤을 얻는다. */
const scoreOf = (s: SolitaireState) => placed(s) * 10 + (placed(s) === 52 ? Math.max(0, 480 - s.moves * 2) : 0);

export const solitaireCore: GameCore<SolitaireState, SolitaireInput> = {
  rulesetVersion: 1,
  init(seed) {
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => i), seedState(seed)).items;
    const tableau = Array.from({ length: 7 }, (_, i) => {
      const pile = deck.splice(0, i + 1);
      return { down: pile.slice(0, -1), up: pile.slice(-1) };
    });
    return { stock: deck, waste: [], foundations: [0, 0, 0, 0], tableau, moves: 0, ended: false };
  },
  parseInput(raw) {
    if (raw === "draw" || raw === "finish" || raw === "end") return raw;
    const { from, to, n } = (raw ?? {}) as { from?: unknown; to?: unknown; n?: unknown };
    if ((from === "w" || isColumn(from) || (typeof from === "string" && /^f[0-3]$/.test(from))) && (to === "f" || isColumn(to)) && Number.isSafeInteger(n)) {
      return { from: from as Source, to, n: n as number };
    }
    throw new Error("알 수 없는 입력");
  },
  apply(state, input) {
    if (!isLegal(this.publicView!(state) as SolitaireView, input)) throw new Error("규칙에 어긋난 움직임");
    if (input === "end") return { ...state, ended: true };
    if (input === "finish") return { ...state, stock: [], waste: [], foundations: [13, 13, 13, 13], tableau: state.tableau.map(() => ({ down: [], up: [] })) };
    const moves = state.moves + 1;
    if (input === "draw") {
      if (!state.stock.length) return { ...state, moves, stock: state.waste.toReversed(), waste: [] };
      return { ...state, moves, stock: state.stock.slice(0, -1), waste: [...state.waste, state.stock.at(-1)!] };
    }
    const cards = cardsAt(this.publicView!(state) as SolitaireView, input.from, input.n)!;
    const next = { ...state, moves, waste: input.from === "w" ? state.waste.slice(0, -1) : state.waste, foundations: [...state.foundations], tableau: [...state.tableau] };
    if (typeof input.from === "number") {
      const { down, up } = state.tableau[input.from]!, left = up.slice(0, -input.n);
      // 앞면이 다 떠나면 아래 카드가 뒤집힌다.
      next.tableau[input.from] = left.length || !down.length ? { down, up: left } : { down: down.slice(0, -1), up: down.slice(-1) };
    } else if (input.from !== "w") next.foundations[Number(input.from[1])]!--;
    if (input.to === "f") next.foundations[suitOf(cards[0]!)]!++;
    else next.tableau[input.to] = { ...next.tableau[input.to]!, up: [...next.tableau[input.to]!.up, ...cards] };
    return next;
  },
  result(state) {
    const over = state.ended || placed(state) === 52, score = scoreOf(state);
    return { over, score, failed: over && !score };
  },
  publicView(state): SolitaireView {
    return {
      stock: state.stock.length, waste: state.waste.length, wasteTop: state.waste.at(-1) ?? null, foundations: state.foundations,
      tableau: state.tableau.map((p) => ({ down: p.down.length, up: p.up })), moves: state.moves, score: scoreOf(state), won: placed(state) === 52, over: this.result(state).over,
    };
  },
};
