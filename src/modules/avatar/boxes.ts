import { findItem, type Rarity } from "./catalog";

/**
 * 랜덤 상자. 게임으로 모은 포인트로만 연다.
 * 이미 가진 아이템은 나오지 않으므로, 아이템 수만큼 열면 모두 모인다.
 */
export interface Box { id: string; name: string; summary: string; price: number; items: readonly string[] }

export const BOXES: readonly Box[] = [
  {
    id: "hair", name: "머리 상자", summary: "상점에서 팔지 않는 머리 모양이 들어 있어요", price: 300,
    items: [
      "hair.slick", "hair.low-tail", "hair.half-up", "hair.braid", "hair.buns", "hair.wolf", "hair.twin-tails", "hair.spiky", "hair.flowing", "hair.princess",
      "hair.warrior-tail", "hair.pompadour", "hair.top-knot", "hair.binyeo", "hair.drill-tails", "hair.hime", "hair.ember-tips", "hair.mermaid-braid",
      "hair.aurora", "hair.crown-braid",
    ],
  },
  {
    id: "outfit", name: "의상 상자", summary: "상자에서만 나오는 옷과 모자, 소품이 들어 있어요", price: 350,
    items: [
      "outfit.scout", "outfit.corsair", "outfit.knight", "hat.bandana",
      "outfit.merchant", "outfit.festival", "outfit.scholar", "outfit.detective", "outfit.tea-dress", "outfit.night-watch", "outfit.rose-coat", "outfit.snow-robe",
      "hat.flower-crown", "hat.feather", "hat.top", "shoes.ribbon", "accessory.satchel",
    ],
  },
  {
    id: "gala", name: "예복 상자", summary: "드레스와 갑옷, 왕관처럼 가장 화려한 차림이 들어 있어요", price: 400,
    items: [
      "outfit.stage", "outfit.white-tuxedo", "hat.witch", "hat.captain", "hat.rose-band", "hat.moon-pins", "hat.wisteria", "glasses.masquerade",
      "outfit.rose-gown", "outfit.night-lace", "outfit.petal-dress", "outfit.archmage", "outfit.shadow", "hat.crystal-tiara", "hat.plume-helm", "shoes.gold-greaves",
      "shoes.glass-heels", "shoes.winged-boots", "outfit.star-gown", "outfit.dragon-robe", "outfit.marshal", "outfit.paladin", "outfit.dragon-armor", "outfit.celestial",
      "hat.royal-crown",
    ],
  },
  {
    id: "treasure", name: "보물 상자", summary: "날개와 무기, 함께 다니는 친구가 들어 있어요", price: 400,
    items: [
      "back.bat-wings", "hand.star-wand", "hand.painted-fan", "hand.lace-parasol", "hand.lion-shield", "pet.wisp", "pet.ghost", "pet.butterflies",
      "hat.fox-ears", "hat.bunny-ears", "glasses.star-shades", "back.raven-wings", "back.fairy-wings", "back.butterfly-wings", "back.royal-mantle", "hand.holy-sword",
      "hand.moon-scythe", "hand.moon-staff", "hand.grimoire", "hand.crystal-bow", "pet.owl", "hat.demon-horns", "glasses.fox-mask", "back.dragon-wings",
      "back.phoenix-wings", "back.fox-tails", "back.crescent-moon", "hand.ember-sword", "pet.baby-dragon", "pet.fire-chick", "pet.star-ring", "hat.halo",
    ],
  },
];

export const findBox = (id: string) => BOXES.find((b) => b.id === id);
export const boxOf = (itemId: string) => BOXES.find((b) => b.items.includes(itemId));

/** 등급이 뽑힐 비율. 남은 아이템이 없는 등급은 빼고 다시 나눈다. */
const WEIGHTS: Readonly<Partial<Record<Rarity, number>>> = { uncommon: 60, rare: 30, epic: 10 };

export interface Odds { id: string; chance: number }

/** 아직 없는 아이템마다 이번에 나올 확률. 모두 더하면 1이다. */
export function boxOdds(box: Box, owned: ReadonlySet<string>): Odds[] {
  const left = box.items.filter((id) => !owned.has(id)).map((id) => ({ id, rarity: findItem(id)!.rarity }));
  const total = [...new Set(left.map((i) => i.rarity))].reduce((sum, r) => sum + WEIGHTS[r]!, 0);
  return left.map(({ id, rarity }) => ({ id, chance: WEIGHTS[rarity]! / total / left.filter((i) => i.rarity === rarity).length }));
}

/** roll은 0 이상 1 미만의 고른 난수. */
export function pick(odds: readonly Odds[], roll: number): string {
  let sum = 0;
  for (const { id, chance } of odds) if (roll < (sum += chance)) return id;
  return odds.at(-1)!.id;
}
