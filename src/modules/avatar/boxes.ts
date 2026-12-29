import { findItem, type Rarity } from "./catalog";
import { BOXED_HAIR, hairOfKind, STARLIT_HAIR } from "./hairdos";
import type { HairKind } from "./hairkit";
import { BOXED_LOOKS } from "./looks";
import { HANGOUTS, MASCOTS, MIXED_BOXES, RELICS, SET_BOXES, setPieces, type ThemeSet } from "./sets";

/**
 * 랜덤 상자. 게임으로 모은 포인트로만 연다.
 * 이미 가진 아이템은 나오지 않으므로, 아이템 수만큼 열면 모두 모인다.
 */
export interface Box { id: string; name: string; summary: string; price: number; items: readonly string[] }

/** 머리를 갈래별로 모은 상자. 원하는 길이나 모양을 골라 뽑는다. */
const HAIR_BOXES: readonly (readonly [HairKind, name: string, summary: string])[] = [
  ["short", "짧은 머리 상자", "부채 볏 머리와 눈 쌓인 머리, 굵게 꼰 머리처럼 짧은 머리만 모았어요"],
  ["bob", "단발 상자", "별 핀 단발과 해돋이 단발, 얼음 결 단발처럼 단발만 모았어요"],
  ["long", "긴 머리 상자", "솜사탕 긴 머리와 물결 인어 머리, 숲 요정 긴 머리처럼 긴 머리만 모았어요"],
  ["curl", "곱슬머리 상자", "솜사탕 구름머리와 라벤더 거품 곱슬처럼 볶은 머리만 모았어요"],
  ["tied", "묶은 머리 상자", "방울방울 포니테일과 금빛 긴 포니테일처럼 하나로 묶은 머리만 모았어요"],
  ["twin", "양갈래 상자", "용수철 양갈래와 흩날리는 긴 양갈래처럼 둘로 묶은 머리만 모았어요"],
  ["braid", "땋은 머리 상자", "꽃 땋은 머리와 눈꽃 땋은 머리처럼 촘촘히 땋은 머리만 모았어요"],
  ["bun", "올림머리 상자", "술 단 쌍당고와 꽃 두른 당고처럼 틀어 올린 머리만 모았어요"],
  ["odd", "별난 머리 상자", "여우 귀와 외뿔, 버섯 머리와 정원이 된 머리처럼 별난 머리만 모았어요"],
];

const piecesOf = (sets: readonly ThemeSet[]) => sets.flatMap(setPieces);

export const BOXES: readonly Box[] = [
  {
    id: "hair", name: "머리 상자", summary: "상점에서 팔지 않는 머리 모양이 들어 있어요", price: 300,
    items: [
      "hair.slick", "hair.low-tail", "hair.half-up", "hair.braid", "hair.buns", "hair.wolf", "hair.twin-tails", "hair.spiky", "hair.flowing", "hair.princess",
      "hair.warrior-tail", "hair.pompadour", "hair.top-knot", "hair.binyeo", "hair.drill-tails", "hair.hime", "hair.ember-tips", "hair.mermaid-braid",
      "hair.aurora", "hair.crown-braid",
      "hair.star-buns", "hair.undercut", "hair.twin-braids", "hair.feather-cut", "hair.lion", "hair.comet-tail", "hair.waterfall", "hair.frost-ponytail",
      "hair.mohawk", "hair.flower-halo", "hair.moon-loops", "hair.fishtail", "hair.quiff", "hair.tidal", "hair.ribbon-twins", "hair.star-bob",
      "hair.warlord-knot", "hair.wildfire", "hair.big-curls", "hair.icicle", "hair.butterfly-clips", "hair.split-tone",
    ],
  },
  { id: "salon", name: "꽃단장 상자", summary: "은하수 긴 머리와 달토끼 똥머리, 용의 눈처럼 상점에 없는 머리와 얼굴이 들어 있어요", price: 300, items: [...BOXED_HAIR, ...BOXED_LOOKS] },
  { id: "starlit", name: "별빛 미용실 상자", summary: "오로라 해파리 머리, 불새 깃 긴 머리, 은하 쌍당고처럼 품이 많이 든 머리만 모았어요", price: 300, items: STARLIT_HAIR },
  ...HAIR_BOXES.map(([kind, name, summary]) => ({ id: `hair-${kind}`, name, summary, price: 300, items: hairOfKind(kind) })),
  {
    ...MIXED_BOXES.outfit, price: 350,
    items: [
      ...piecesOf(MIXED_BOXES.outfit.sets),
      "outfit.scout", "outfit.corsair", "outfit.knight", "hat.bandana",
      "outfit.merchant", "outfit.festival", "outfit.scholar", "outfit.detective", "outfit.tea-dress", "outfit.night-watch", "outfit.rose-coat", "outfit.snow-robe",
      "hat.flower-crown", "hat.feather", "hat.top", "shoes.ribbon", "accessory.satchel",
    ],
  },
  {
    ...MIXED_BOXES.gala, price: 400,
    items: [
      ...piecesOf(MIXED_BOXES.gala.sets),
      "outfit.stage", "outfit.white-tuxedo", "hat.witch", "hat.captain", "hat.rose-band", "hat.moon-pins", "hat.wisteria", "glasses.masquerade",
      "outfit.rose-gown", "outfit.night-lace", "outfit.petal-dress", "outfit.archmage", "outfit.shadow", "hat.crystal-tiara", "hat.plume-helm", "shoes.gold-greaves",
      "shoes.glass-heels", "shoes.winged-boots", "outfit.star-gown", "outfit.dragon-robe", "outfit.marshal", "outfit.paladin", "outfit.dragon-armor", "outfit.celestial",
      "hat.royal-crown",
    ],
  },
  {
    id: "treasure", name: "보물 상자", summary: "색유리 날개와 용뼈 대검, 등잔 정령처럼 날개와 무기와 친구가 들어 있어요", price: 400,
    items: [
      ...RELICS.map(([part]) => part.id),
      "back.bat-wings", "hand.star-wand", "hand.painted-fan", "hand.lace-parasol", "hand.lion-shield", "pet.wisp", "pet.ghost", "pet.butterflies",
      "hat.fox-ears", "hat.bunny-ears", "glasses.star-shades", "back.raven-wings", "back.fairy-wings", "back.butterfly-wings", "back.royal-mantle", "hand.holy-sword",
      "hand.moon-scythe", "hand.moon-staff", "hand.grimoire", "hand.crystal-bow", "pet.owl", "hat.demon-horns", "glasses.fox-mask", "back.dragon-wings",
      "back.phoenix-wings", "back.fox-tails", "back.crescent-moon", "hand.ember-sword", "pet.baby-dragon", "pet.fire-chick", "pet.star-ring", "hat.halo",
    ],
  },
  {
    id: "effect", name: "효과 상자", summary: "하늘 고래와 빛의 날개, 용과 번개처럼 몸을 감싸고 움직이는 효과가 들어 있어요", price: 400,
    items: [
      "effect.melody", "effect.butterflies", "effect.maple-storm", "effect.cherry-storm", "effect.gale", "effect.water-ring", "effect.constellation", "effect.gold-rain",
      "effect.inferno", "effect.azure-fire", "effect.violet-fire", "effect.jade-fire", "effect.blizzard", "effect.ice-crystals", "effect.fireworks", "effect.meteors",
      "effect.rose-sigil", "effect.moon-sigil", "effect.siren", "effect.sun-sigil", "effect.thunder", "effect.galaxy", "effect.heaven", "effect.spirit-swords",
      "effect.azure-dragon", "effect.golden-dragon", "effect.phoenix", "effect.black-hole",
      "effect.confetti", "effect.paw-prints", "effect.sky-lanterns", "effect.aurora", "effect.koi", "effect.ink-brush", "effect.sky-whale", "effect.light-wings", "effect.clock-of-ages", "effect.blossom-tree",
    ],
  },
  {
    ...MIXED_BOXES.police, price: 400,
    items: [
      ...piecesOf(MIXED_BOXES.police.sets),
      "hand.police-baton", "hand.riot-shield", "accessory.police-radio", "accessory.gold-badge", "shoes.swat-boots", "outfit.racer", "glasses.skull-mask", "accessory.honor-sash",
      "outfit.swat", "hat.swat-helmet", "glasses.cyber-visor", "outfit.astronaut", "hat.space-helmet", "pet.police-dog", "outfit.chief", "pet.police-drone",
    ],
  },
  {
    id: "legend", name: "전설 상자", summary: "빛나는 날개와 무기, 왕관과 신비한 친구가 들어 있어요", price: 400,
    items: [
      "accessory.fur-stole", "accessory.hip-flowers", "accessory.potion-belt", "glasses.rose-patch", "shoes.jester-shoes", "outfit.harlequin", "hat.star-hood", "pet.jade-turtle",
      "back.aurora-ribbon", "back.clockwork-wings", "back.cursed-chains", "hand.frost-spear", "hand.royal-lance", "hand.phoenix-fan", "hand.spirit-orb", "outfit.emerald-gown",
      "outfit.moon-priest", "outfit.samurai", "outfit.mermaid", "hat.antlers", "hat.bridal-veil", "hat.valkyrie", "hat.phoenix-pin", "glasses.crystal-mask",
      "shoes.flame-boots", "shoes.crystal-boots", "shoes.cloud-boots", "pet.griffin", "pet.spirit-trio", "pet.golden-carp", "back.seraph-wings", "back.crystal-wings",
      "back.demon-wings", "back.sun-wheel", "back.lotus-throne", "hand.thunder-hammer", "hand.dark-greatsword", "outfit.frost-queen", "outfit.sun-emperor", "outfit.void-knight",
      "outfit.phoenix-robe", "hat.flame-crown", "hat.frost-crown", "hat.star-crown", "pet.frost-wolf", "pet.crystal-fox", "pet.moon-jelly", "pet.shoulder-dragon",
    ],
  },
  {
    id: "mood", name: "표정과 풍경 상자", summary: "하트 눈과 타오르는 눈, 풍선껌과 풍선 다발, 프로필 뒤에 펼치는 풍경이 들어 있어요", price: 300,
    items: [
      "face.heart-eyes", "face.teary", "face.furious", "face.dizzy", "face.star-eyes", "face.smug",
      "face.blank-stare", "face.tongue-out", "face.freckles", "face.serene-lashes", "face.rainbow-eyes", "face.glowing-eyes",
      "face.abyss-eyes", "face.ember-eyes", "glasses.pixel-shades", "glasses.red-blue", "glasses.dream-goggles", "glasses.bubblegum",
      "glasses.lip-rose", "glasses.nose-bandage", "accessory.balloon-bunch", "accessory.flower-lei", "accessory.retro-camera", "accessory.neck-headphones",
      "accessory.rainbow-scarf", "accessory.giant-ribbon", "background.sea-palace", "background.star-deck", "background.firework-river", "background.grand-library",
      "background.haunted-manor", "background.mist-falls", "background.snow-village", "background.candy-hills", "background.bamboo-dawn", "background.sunset-rooftop",
      "background.cozy-room", "background.autumn-gate",
    ],
  },
  { ...MIXED_BOXES.mascot, price: 300, items: [...piecesOf(MIXED_BOXES.mascot.sets), ...MASCOTS.map(([part]) => part.id)] },
  { ...MIXED_BOXES.hangout, price: 300, items: [...piecesOf(MIXED_BOXES.hangout.sets), ...HANGOUTS.map(([part]) => part.id)] },
  ...SET_BOXES.map(({ id, name, summary, sets }) => ({ id, name, summary, price: 300, items: piecesOf(sets) })),
];

export const findBox = (id: string) => BOXES.find((b) => b.id === id);
export const boxOf = (itemId: string) => BOXES.find((b) => b.items.includes(itemId));

/** 등급이 뽑힐 비율. 남은 아이템이 없는 등급은 빼고 다시 나눈다. */
export const WEIGHTS: Readonly<Partial<Record<Rarity, number>>> = { uncommon: 60, rare: 30, epic: 10, mythic: 3 };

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
