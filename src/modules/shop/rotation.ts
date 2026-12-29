import { createHash } from "node:crypto";
import { kstDate, startOfKstDay } from "@/lib/time";
import { BOXES, WEIGHTS } from "@/modules/avatar/boxes";
import { findItem, type Rarity } from "@/modules/avatar/catalog";

/**
 * 오늘의 진열대. 상자에서만 나오는 아이템 가운데 몇 가지를 회원마다 날마다 다르게 골라 하루 동안 판다.
 * 회원과 날짜로 계산하므로 저장하지 않고, 새로 고쳐도 바뀌지 않는다. 무작위로 나오는 상자보다 비싼 대신 골라서 산다.
 */
export const DAILY_COUNT = 6;
export const DAILY_PRICES: Readonly<Partial<Record<Rarity, number>>> = { uncommon: 450, rare: 900, epic: 2000, mythic: 6000 };
/** 오늘의 할인. 열에 두 번쯤 붙고, 고급 아이템은 할인해도 상자 값보다 싸지지 않게 30%까지만 깎는다. */
const SALE_CHANCE = 0.2;
const saleOf = (rarity: Rarity, roll: number) => { const cuts = rarity === "uncommon" ? [20, 30] : [20, 30, 30, 40]; return roll < SALE_CHANCE ? cuts[Math.floor((roll / SALE_CHANCE) * cuts.length)]! : 0; };
/** 0 초과 1 이하의 고른 값. 같은 글이면 언제나 같다. */
const lot = (text: string) => (createHash("sha256").update(text).digest().readUIntBE(0, 6) + 1) / 2 ** 48;
/** 같은 칸의 아이템이 하루에 이보다 많이 나오지 않는다. */
const MOST_PER_SLOT = 2;

const POOL = BOXES.flatMap((box) => box.items.map((id) => { const { slot, rarity } = findItem(id)!; return { id, slot, rarity }; }));
const CROWD = POOL.reduce((n, { rarity }) => n.set(rarity, (n.get(rarity) ?? 0) + 1), new Map<Rarity, number>());

export interface Offer { id: string; price: number; /** 할인율(%). 할인하지 않으면 0 */ off: number; /** 할인하기 전의 값 */ was: number }
/** 이 회원에게 파는 오늘 값. 상자에서만 나오는 아이템이 아니면 null이다. 오늘 진열했는지는 dailyPicks가 정한다. */
export function dailyOffer(userId: string, now: Date, itemId: string): Offer | null {
  const found = POOL.find((p) => p.id === itemId);
  if (!found) return null;
  const was = DAILY_PRICES[found.rarity]!, off = saleOf(found.rarity, lot(`sale:${userId}:${kstDate(now)}:${itemId}`) - 2 ** -48);
  return { id: itemId, was, off, price: Math.round((was * (100 - off)) / 1000) * 10 };
}

/** 오늘 0시와 다음에 바뀌는 시각(한국 시간) */
export const dailyWindow = (now: Date) => { const from = startOfKstDay(now); return { from, until: new Date(from.getTime() + 86_400_000) }; };

/**
 * 오늘 파는 아이템. had는 오늘 0시 전부터 가진 아이템이다. 오늘 얻은 것까지 빼면 살 때마다 목록이 바뀌어,
 * 하루에 정한 개수보다 많이 고를 수 있게 된다.
 */
export function dailyPicks(userId: string, now: Date, had: ReadonlySet<string>): string[] {
  const day = kstDate(now), used = new Map<string, number>(), picks: string[] = [];
  // 무게가 다른 제비를 한 번에 뽑는 방법(Efraimidis–Spirakis). 가진 것을 빼도 나머지의 차례는 그대로다.
  const drawn = POOL.filter((p) => !had.has(p.id)).map((p) => {
    return { ...p, turn: (-Math.log(lot(`daily:${userId}:${day}:${p.id}`)) * CROWD.get(p.rarity)!) / WEIGHTS[p.rarity]! };
  }).sort((a, b) => a.turn - b.turn);
  for (const most of [MOST_PER_SLOT, Infinity]) for (const { id, slot } of drawn) {
    if (picks.length === DAILY_COUNT) return picks;
    if (picks.includes(id) || (used.get(slot) ?? 0) >= most) continue;
    picks.push(id); used.set(slot, (used.get(slot) ?? 0) + 1);
  }
  return picks;
}
