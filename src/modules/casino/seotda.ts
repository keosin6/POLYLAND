/** 화투 1~10월에서 두 장씩, 스무 장. 짝수 번호가 그 달의 앞장(1·3·8월은 광, 4·7·9월은 열끗)이다. */
export const SEOTDA_DECK = 20;
export const monthOf = (card: number) => Math.floor(card / 2) + 1;
export const isMain = (card: number) => card % 2 === 0;
export const isBright = (card: number) => isMain(card) && [1, 3, 8].includes(monthOf(card));
export const hwatuName = (card: number) => `${monthOf(card)}월${isBright(card) ? " 광" : ""}`;

const PAIRS: Readonly<Record<string, readonly [name: string, rank: number]>> = { "1,2": ["알리", 60], "1,4": ["독사", 59], "1,9": ["구삥", 58], "1,10": ["장삥", 57], "4,10": ["장사", 56], "4,6": ["세륙", 55] };
const ALI = 60;

export interface SeotdaHand { name: string; rank: number; special?: "judge" | "catcher" | "replay" | "bigReplay" }

/** 혼자 놓고 본 족보. 광땡 100 이상, 땡 71~80, 알리부터 세륙 55~60, 끗 0~9. */
export function readHand(cards: readonly number[]): SeotdaHand {
  const [a, b] = [...cards].sort((x, y) => x - y) as [number, number], [m, n] = [monthOf(a), monthOf(b)], main = isMain(a) && isMain(b);
  if (isBright(a) && isBright(b)) return m === 3 ? { name: "38광땡", rank: 103 } : { name: `1${n}광땡`, rank: 101 };
  if (m === n) return { name: m === 10 ? "장땡" : `${m}땡`, rank: 70 + m };
  const pair = PAIRS[`${m},${n}`];
  if (pair) return { name: pair[0], rank: pair[1] };
  const points = (m + n) % 10;
  if (m === 4 && n === 7 && main) return { name: "암행어사", rank: 1, special: "judge" };
  if (m === 3 && n === 7 && main) return { name: "땡잡이", rank: 0, special: "catcher" };
  if (m === 4 && n === 9) return main ? { name: "멍텅구리구사", rank: 3, special: "bigReplay" } : { name: "구사", rank: 3, special: "replay" };
  return { name: points === 9 ? "갑오" : points ? `${points}끗` : "망통", rank: points };
}

export type Pair = [number, number];
/** 세 장에서 고를 수 있는 두 장. 혼자 놓고 봐서 센 것부터 */
export const pairsOf = (cards: readonly number[]): Pair[] =>
  cards.flatMap((a, i) => cards.slice(i + 1).map((b): Pair => [a, b])).sort((x, y) => readHand(y).rank - readHand(x).rank);

/** 함께 겨룬 패를 보고 정한 세기. replay면 이 사람들끼리 패를 새로 받는다. */
export function compareSeotda(hands: readonly (readonly number[])[]): { scores: number[]; replay: boolean } {
  const read = hands.map(readHand);
  const best = Math.max(...read.map((h) => h.rank));
  const scores = read.map((h) => {
    if (h.special === "judge" && read.some((o) => o.rank === 101)) return 102;
    // 땡잡이는 장땡을 잡지 못한다.
    if (h.special === "catcher" && best >= 71 && best <= 79) return 79.5;
    return h.rank;
  });
  const top = Math.max(...scores);
  const replay = (top <= ALI && read.some((h) => h.special === "replay")) || (top <= 79.5 && read.some((h) => h.special === "bigReplay"));
  return { scores, replay };
}
