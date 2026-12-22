import type { AvatarSlot } from "./slots";
import * as p from "./parts";
import * as s from "./shop-parts";
import type { AvatarPart } from "./sprite";

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "limited";
export const RARITY_NAMES: Readonly<Record<Rarity, string>> = { common: "일반", uncommon: "고급", rare: "희귀", epic: "특급", limited: "한정" };
/** 의상실과 상점이 보여 주는 칸과 순서. */
export const DRESS_SLOTS = [
  ["hair", "머리"], ["face", "얼굴"], ["outfit", "옷"], ["shoes", "신발"], ["hat", "모자"], ["glasses", "안경"], ["accessory", "소품"], ["background", "배경"],
] as const satisfies readonly (readonly [AvatarSlot, string])[];
export type DressSlot = (typeof DRESS_SLOTS)[number][0];

export interface CatalogItem {
  id: string;
  slot: DressSlot;
  name: string;
  rarity: Rarity;
  /** null이면 상점에서 팔지 않는다. */
  price: number | null;
  stockLimit: number | null;
  /** 배경은 파츠 대신 backdrops.ts에 같은 ID로 그린다. */
  part?: AvatarPart;
}

const item = (part: AvatarPart, name: string, rarity: Rarity, price: number | null, stockLimit: number | null = null): CatalogItem =>
  ({ id: part.id, slot: part.slot as DressSlot, name, rarity, price, stockLimit, part });
const backdrop = (id: string, name: string, rarity: Rarity, price: number): CatalogItem => ({ id, slot: "background", name, rarity, price, stockLimit: null });

/** 첫 입장 때 고르는 것. 고른 하나만 받고 나머지는 상점에서 살 수 있다. */
export const STARTER_HAIR = [item(p.chestnutShort, "밤색 짧은 머리", "common", 120), item(p.inkBob, "먹색 단발", "common", 120), item(p.wheatBob, "밀색 단발", "common", 120)] as const;
export const STARTER_OUTFITS = [item(p.patrolCoat, "순찰복", "common", 150), item(p.townCoat, "마을 외투", "common", 150), item(p.forestCoat, "숲지기 외투", "common", 150)] as const;
export const STARTER_HAT = item(p.patrolCap, "순찰모", "common", null);
/** 모두가 받는 것. */
export const STARTER_BASICS = [item(p.calmFace, "차분한 얼굴", "common", null), item(p.boots, "가죽 장화", "common", null), STARTER_HAT] as const;

/** 모든 아이템의 원본. DB 시드, 의상실, 상점이 이 목록에서 나온다. 판매 여부와 재고는 DB가 정한다. */
export const ITEMS: readonly CatalogItem[] = [
  ...STARTER_HAIR,
  ...STARTER_OUTFITS,
  ...STARTER_BASICS,
  item(s.ponytail, "높이 묶은 머리", "uncommon", 300),
  item(s.cloudCurls, "구름 곱슬", "rare", 650),
  item(s.silverLong, "은빛 긴 머리", "rare", 700),
  item(s.smileFace, "웃는 얼굴", "common", 100),
  item(s.sleepyFace, "졸린 얼굴", "common", 100),
  item(s.winkFace, "눈 찡긋", "uncommon", 240),
  item(s.raincoat, "빗길 우비", "uncommon", 350),
  item(s.bakerApron, "빵집 앞치마", "uncommon", 350),
  item(s.knitSweater, "겨울 스웨터", "uncommon", 400),
  item(s.ceremonyCoat, "의전 예복", "epic", 1600),
  item(s.canvasShoes, "캔버스화", "common", 120),
  item(s.rainBoots, "노란 장화", "uncommon", 220),
  item(s.furBoots, "털 장화", "uncommon", 260),
  item(s.strawHat, "밀짚모자", "uncommon", 280),
  item(s.woolBeanie, "방울 털모자", "uncommon", 280),
  item(s.mushroomHat, "버섯 모자", "rare", 800),
  item(p.roundGlasses, "동그란 안경", "common", 150),
  item(s.sunglasses, "검은 안경", "uncommon", 260),
  item(s.monocle, "외알 안경", "rare", 600),
  item(s.redScarf, "붉은 목도리", "uncommon", 240),
  item(s.patrolLantern, "순찰 등불", "rare", 550),
  item(s.villageCat, "마을 고양이", "epic", 1800),
  item(s.starCape, "별밤 망토", "limited", 1200, 50),
  backdrop("background.harbor", "노을 항구", "uncommon", 400),
  backdrop("background.star-hill", "별빛 언덕", "rare", 600),
  backdrop("background.lantern-alley", "등불 골목", "rare", 700),
];

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const findItem = (id: string) => BY_ID.get(id);

/** 장착한 아이템 ID를 그릴 수 있는 파츠로 바꾼다. 그림이 없는 ID는 건너뛴다. */
export function lookFromItems(itemIds: readonly string[]): AvatarPart[] {
  return [p.base, ...itemIds.flatMap((id) => findItem(id)?.part ?? [])];
}

export const backdropOf = (itemIds: readonly string[]) => itemIds.find((id) => findItem(id)?.slot === "background");

/** 같은 칸의 아이템을 바꿔 입은 모습. */
export function wearItem(itemIds: readonly string[], id: string): string[] {
  const slot = findItem(id)?.slot;
  return [...itemIds.filter((other) => findItem(other)?.slot !== slot), id];
}
