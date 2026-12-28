import { type DressSlot, wearItem } from "./catalog";
import { BOXES_WITH_SETS, setLook, type ThemeSet } from "./sets";

const ALL = BOXES_WITH_SETS.flatMap((box) => box.sets.map((set) => ({ boxId: box.id, set })));
const BASES = [["hair.short-chestnut", "face.calm", "outfit.town", "shoes.boots"], ["hair.ponytail", "face.calm", "outfit.town", "shoes.boots"]] as const;
export interface Showcase { boxId: string; set: ThemeSet; look: string[] }

/** 뽑기방 마네킹이 입는 오늘의 세트. 날짜(2026-12-28)만으로 정해져 모두 같은 것을 보고, 날마다 바뀐다. */
export function showcaseOf(date: string): Showcase[] {
  const day = Math.floor(Date.parse(date) / 86_400_000), half = Math.floor(ALL.length / 2);
  return BASES.map((base, i) => { const pick = ALL[(day * 5 + i * half) % ALL.length]!; return { ...pick, look: setLook(pick.set).reduce<string[]>(wearItem, [...base]) }; });
}

/** 상점 마네킹의 차림. 파는 물건 하나를 날마다 바꿔 입고, 코너마다 바탕이 되는 옷이 다르다. */
export function dummyOf(date: string, slot: DressSlot, goods: readonly string[]): { id: string; look: string[] } {
  const day = Math.floor(Date.parse(date) / 86_400_000), id = goods[(day + slot.length) % goods.length]!;
  return { id, look: wearItem(slot.length % 2 ? BASES[0] : BASES[1], id) };
}

/** 도감 서고의 마네킹. 바탕이 되는 옷 위에 모은 것만 걸친다. */
export const dressedIn = (pieces: readonly string[], seed: number) => pieces.reduce<string[]>(wearItem, [...BASES[seed % 2]!]);
