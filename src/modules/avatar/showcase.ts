import { wearItem } from "./catalog";
import { BOXES_WITH_SETS, setLook, type ThemeSet } from "./sets";

const ALL = BOXES_WITH_SETS.flatMap((box) => box.sets.map((set) => ({ boxId: box.id, set })));
const BASES = [["hair.short-chestnut", "face.calm", "outfit.town", "shoes.boots"], ["hair.ponytail", "face.calm", "outfit.town", "shoes.boots"]] as const;
export interface Showcase { boxId: string; set: ThemeSet; look: string[] }

/** 뽑기방 마네킹이 입는 오늘의 세트. 날짜(2026-12-28)만으로 정해져 모두 같은 것을 보고, 날마다 바뀐다. */
export function showcaseOf(date: string): Showcase[] {
  const day = Math.floor(Date.parse(date) / 86_400_000), half = Math.floor(ALL.length / 2);
  return BASES.map((base, i) => { const pick = ALL[(day * 5 + i * half) % ALL.length]!; return { ...pick, look: setLook(pick.set).reduce<string[]>(wearItem, [...base]) }; });
}
