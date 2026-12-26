/** 0부터 max-1까지 고르게 뽑는 난수. 서버에서는 crypto.randomInt를 넘긴다. */
export type Roll = (max: number) => number;

export function shuffled(size: number, roll: Roll): number[] {
  const deck = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) { const j = roll(i + 1); [deck[i], deck[j]] = [deck[j]!, deck[i]!]; }
  return deck;
}

// 트럼프: 0~51. 무늬는 13으로 나눈 몫, 숫자는 나머지(0이 2, 12가 A)
export const rankOf = (card: number) => card % 13;
export const suitOf = (card: number) => Math.floor(card / 13);
export const RANK_NAMES = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;
export const SUITS = [["♠", "스페이드"], ["♥", "하트"], ["♦", "다이아몬드"], ["♣", "클로버"]] as const;
export const cardName = (card: number) => `${SUITS[suitOf(card)]![1]} ${RANK_NAMES[rankOf(card)]}`;
