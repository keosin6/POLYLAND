import { rankOf, suitOf } from "./cards";

const NAMES = ["하이 카드", "원 페어", "투 페어", "트리플", "스트레이트", "플러시", "풀하우스", "포카드", "스트레이트 플러시"] as const;
const pack = (kind: number, ranks: readonly number[]) => ranks.slice(0, 5).concat(Array(5).fill(0)).slice(0, 5).reduce((n, r) => n * 13 + r, kind);
const straightTop = (ranks: readonly number[]) => {
  const has = new Set(ranks);
  for (let top = 12; top >= 4; top--) if ([0, 1, 2, 3, 4].every((d) => has.has(top - d))) return top;
  return [12, 0, 1, 2, 3].every((r) => has.has(r)) ? 3 : null;
};

/** 다섯 장에서 일곱 장까지 가운데 가장 좋은 다섯 장의 세기. 클수록 세다. */
export function readPoker(cards: readonly number[]): { name: string; kind: number; score: number } {
  const done = (kind: number, ranks: readonly number[]) => ({ name: kind === 8 && ranks[0] === 12 ? "로열 플러시" : NAMES[kind]!, kind, score: pack(kind, ranks) });
  const ranks = cards.map(rankOf).sort((a, b) => b - a);
  const flush = [0, 1, 2, 3].map((s) => cards.filter((c) => suitOf(c) === s).map(rankOf).sort((a, b) => b - a)).find((r) => r.length >= 5);
  const run = flush && straightTop(flush);
  if (run != null) return done(8, [run]);
  const groups = [...new Set(ranks)].map((r) => [ranks.filter((x) => x === r).length, r] as const).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const [first, second] = groups, rest = (...used: number[]) => ranks.filter((r) => !used.includes(r));
  if (first![0] === 4) return done(7, [first![1], rest(first![1])[0] ?? 0]);
  if (first![0] === 3 && second && second[0] >= 2) return done(6, [first![1], Math.max(...groups.slice(1).filter((g) => g[0] >= 2).map((g) => g[1]))]);
  if (flush) return done(5, flush);
  const straight = straightTop(ranks);
  if (straight !== null) return done(4, [straight]);
  if (first![0] === 3) return done(3, [first![1], ...rest(first![1]).slice(0, 2)]);
  if (first![0] === 2 && second?.[0] === 2) return done(2, [first![1], second[1], rest(first![1], second[1])[0] ?? 0]);
  if (first![0] === 2) return done(1, [first![1], ...rest(first![1]).slice(0, 3)]);
  return done(0, ranks);
}
