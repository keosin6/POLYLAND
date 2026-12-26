import { rankOf, shuffled, type Roll } from "./cards";

/** 한 벌을 판마다 새로 섞는다. 딜러는 17부터 멈춘다. 나누기와 보험은 없다. */
export interface BlackjackState { deck: number[]; player: number[]; dealer: number[]; doubled: boolean; outcome: BlackjackOutcome | null }
export type BlackjackOutcome = "blackjack" | "win" | "push" | "lose" | "bust";
export const BLACKJACK_MOVES = ["hit", "stand", "double"] as const;
export type BlackjackMove = (typeof BLACKJACK_MOVES)[number];

export function handValue(cards: readonly number[]): { total: number; soft: boolean } {
  let total = 0, aces = 0;
  for (const card of cards) { const r = rankOf(card); if (r === 12) { aces++; total += 11; } else total += Math.min(10, r + 2); }
  while (total > 21 && aces) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
}
const natural = (cards: readonly number[]) => cards.length === 2 && handValue(cards).total === 21;

export function dealBlackjack(roll: Roll): BlackjackState {
  const deck = shuffled(52, roll), player = [deck.pop()!, deck.pop()!], dealer = [deck.pop()!, deck.pop()!];
  const outcome = natural(player) ? (natural(dealer) ? "push" : "blackjack") : natural(dealer) ? "lose" : null;
  return { deck, player, dealer, doubled: false, outcome };
}

function finish(state: BlackjackState): BlackjackState {
  const deck = [...state.deck], dealer = [...state.dealer], mine = handValue(state.player).total;
  while (handValue(dealer).total < 17) dealer.push(deck.pop()!);
  const house = handValue(dealer).total;
  return { ...state, deck, dealer, outcome: house > 21 || mine > house ? "win" : mine === house ? "push" : "lose" };
}

export function playBlackjack(state: BlackjackState, move: BlackjackMove): BlackjackState {
  if (state.outcome) throw new Error("이미 끝난 판");
  if (move === "stand") return finish(state);
  if (move === "double" && state.player.length !== 2) throw new Error("두 장일 때만 두 배로 걸 수 있다");
  const deck = [...state.deck], player = [...state.player, deck.pop()!];
  const next = { ...state, deck, player, doubled: move === "double" }, { total } = handValue(player);
  if (total > 21) return { ...next, outcome: "bust" };
  return move === "double" || total === 21 ? finish(next) : next;
}

/** 건 포인트(두 배로 걸었으면 그 합)에 대해 돌려받는 포인트. */
export const blackjackPayout = (outcome: BlackjackOutcome, bet: number) => ({ blackjack: Math.floor(bet * 2.5), win: bet * 2, push: bet, lose: 0, bust: 0 })[outcome];
