import type { Roll } from "./cards";

/**
 * 한 번 걸면 바로 결과가 나오는 놀이. 고른 것(pick)과 난수로 배수와 화면에 그릴 결과(detail)를 정한다.
 * 건 포인트가 10의 배수이고 배수는 소수 첫째 자리까지라, 받는 포인트는 늘 정수다.
 */
export interface Pick { id: string; title: string; /** 맞혔을 때의 배수. 슬롯처럼 고를 것이 없으면 null */ pays: number | null }
export interface QuickResult { multiplier: number; detail: number[] }
interface QuickGame { picks: readonly Pick[]; /** 평균으로 돌려받는 비율(%) */ back: number; play(pick: string, roll: Roll): QuickResult }

const weighted = (weights: readonly number[], roll: Roll) => {
  let at = roll(weights.reduce((a, b) => a + b, 0));
  return weights.findIndex((w) => (at -= w) < 0);
};
const GO: readonly Pick[] = [{ id: "go", title: "돌리기", pays: null }];

// ---- 슬롯머신 ----
/** triple은 세 개, pair는 두 개가 나왔을 때의 배수 */
export const SYMBOLS = [
  { id: "badge", title: "배지", weight: 2, triple: 50, pair: 3 },
  { id: "car", title: "순찰차", weight: 3, triple: 20, pair: 1 },
  { id: "donut", title: "도넛", weight: 3, triple: 15, pair: 1 },
  { id: "coffee", title: "커피", weight: 4, triple: 8, pair: 0.5 },
  { id: "whistle", title: "호루라기", weight: 4, triple: 5, pair: 0.5 },
] as const;
export function slotsPay([a, b, c]: readonly number[]): number {
  if (a === b && b === c) return SYMBOLS[a!]!.triple;
  const twin = a === b || a === c ? a : b === c ? b : undefined;
  return twin === undefined ? 0 : SYMBOLS[twin]!.pair;
}

// ---- 룰렛 ----
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26] as const;
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const isRed = (n: number) => REDS.has(n);
const rouletteHit = (pick: string, n: number) => {
  if (pick.startsWith("n")) return Number(pick.slice(1)) === n;
  if (n === 0) return false;
  return { red: isRed(n), black: !isRed(n), odd: n % 2 === 1, even: n % 2 === 0, low: n <= 18, high: n > 18, first: n <= 12, second: n > 12 && n <= 24, third: n > 24 }[pick] ?? false;
};

// ---- 주사위 ----
const diceHit = (pick: string, a: number, b: number) => ({ odd: (a + b) % 2 === 1, even: (a + b) % 2 === 0, low: a + b < 7, high: a + b > 7, seven: a + b === 7, double: a === b })[pick] ?? false;

// ---- 동물 경주 ----
export const RACERS = [
  { id: "rabbit", title: "토끼", weight: 35, pays: 2.7 },
  { id: "cat", title: "고양이", weight: 25, pays: 3.8 },
  { id: "dog", title: "강아지", weight: 20, pays: 4.7 },
  { id: "duck", title: "오리", weight: 13, pays: 7.3 },
  { id: "turtle", title: "거북", weight: 7, pays: 13.5 },
] as const;

// ---- 구슬 떨구기 ----
export const ROWS = 10;
export const CUPS = [20, 5, 2, 1.2, 0.6, 0.5, 0.6, 1.2, 2, 5, 20] as const;

export const QUICK = {
  slots: { picks: GO, back: 96, play(_, roll) { const reels = [0, 1, 2].map(() => weighted(SYMBOLS.map((s) => s.weight), roll)); return { multiplier: slotsPay(reels), detail: reels }; } },
  roulette: {
    picks: [
      { id: "red", title: "빨강", pays: 2 }, { id: "black", title: "검정", pays: 2 }, { id: "odd", title: "홀수", pays: 2 }, { id: "even", title: "짝수", pays: 2 },
      { id: "low", title: "1~18", pays: 2 }, { id: "high", title: "19~36", pays: 2 }, { id: "first", title: "1~12", pays: 3 }, { id: "second", title: "13~24", pays: 3 }, { id: "third", title: "25~36", pays: 3 },
      ...Array.from({ length: 37 }, (_, n) => ({ id: `n${n}`, title: `${n}`, pays: 36 })),
    ],
    back: 97,
    play(pick, roll) { const n = roll(37); return { multiplier: rouletteHit(pick, n) ? this.picks.find((p) => p.id === pick)!.pays! : 0, detail: [n] }; },
  },
  dice: {
    picks: [{ id: "odd", title: "홀", pays: 1.9 }, { id: "even", title: "짝", pays: 1.9 }, { id: "low", title: "합 2~6", pays: 2.3 }, { id: "high", title: "합 8~12", pays: 2.3 }, { id: "seven", title: "합 7", pays: 5.8 }, { id: "double", title: "같은 눈", pays: 5.8 }],
    back: 95,
    play(pick, roll) { const a = roll(6) + 1, b = roll(6) + 1; return { multiplier: diceHit(pick, a, b) ? this.picks.find((p) => p.id === pick)!.pays! : 0, detail: [a, b] }; },
  },
  race: {
    picks: RACERS.map(({ id, title, pays }) => ({ id, title, pays })),
    back: 95,
    /** detail은 들어온 차례 */
    play(pick, roll) {
      const left = RACERS.map((_, i) => i), order: number[] = [];
      while (left.length) order.push(left.splice(weighted(left.map((i) => RACERS[i]!.weight), roll), 1)[0]!);
      const first = RACERS[order[0]!]!;
      return { multiplier: first.id === pick ? first.pays : 0, detail: order };
    },
  },
  plinko: { picks: [{ id: "go", title: "떨구기", pays: null }], back: 96, play(_, roll) { const path = Array.from({ length: ROWS }, () => roll(2)); return { multiplier: CUPS[path.reduce((a, b) => a + b, 0)]!, detail: path }; } },
} satisfies Record<string, QuickGame>;
export type QuickId = keyof typeof QUICK;
export const isQuick = (id: string): id is QuickId => Object.hasOwn(QUICK, id);
export const quickGame = (id: QuickId): QuickGame => QUICK[id];
export const quickPayout = (bet: number, multiplier: number) => Math.round(bet * multiplier);
