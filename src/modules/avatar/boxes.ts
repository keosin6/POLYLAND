import { findItem, type DressSlot, type Rarity } from "./catalog";
import { BOXED_HAIR, hairOfKind, STARLIT_HAIR } from "./hairdos";
import { HAIR_KINDS } from "./hairkit";
import { BOXED_LOOKS } from "./looks";
import { HANGOUTS, MASCOTS, RELICS, setPieces, THEME_SETS } from "./sets";

/** 세트나 묶음에 들지 않은 낱개 아이템 */
const SINGLES: readonly string[] = [
    "hair.slick", "hair.low-tail", "hair.half-up", "hair.braid", "hair.buns", "hair.wolf", "hair.twin-tails", "hair.spiky", "hair.flowing", "hair.princess",
    "hair.warrior-tail", "hair.pompadour", "hair.top-knot", "hair.binyeo", "hair.drill-tails", "hair.hime", "hair.ember-tips", "hair.mermaid-braid", "hair.aurora",
    "hair.crown-braid", "hair.star-buns", "hair.undercut", "hair.twin-braids", "hair.feather-cut", "hair.lion", "hair.comet-tail", "hair.waterfall",
    "hair.frost-ponytail", "hair.mohawk", "hair.flower-halo", "hair.moon-loops", "hair.fishtail", "hair.quiff", "hair.tidal", "hair.ribbon-twins", "hair.star-bob",
    "hair.warlord-knot", "hair.wildfire", "hair.big-curls", "hair.icicle", "hair.butterfly-clips", "hair.split-tone",
    "face.heart-eyes", "face.teary", "face.furious", "face.dizzy", "face.star-eyes", "face.smug", "face.blank-stare", "face.tongue-out", "face.freckles",
    "face.serene-lashes", "face.rainbow-eyes", "face.glowing-eyes", "face.abyss-eyes", "face.ember-eyes",
    "glasses.masquerade", "glasses.star-shades", "glasses.fox-mask", "glasses.skull-mask", "glasses.cyber-visor", "glasses.rose-patch", "glasses.crystal-mask",
    "glasses.pixel-shades", "glasses.red-blue", "glasses.dream-goggles", "glasses.bubblegum", "glasses.lip-rose", "glasses.nose-bandage",
    "outfit.scout", "outfit.corsair", "outfit.knight", "outfit.merchant", "outfit.festival", "outfit.scholar", "outfit.detective", "outfit.tea-dress",
    "outfit.night-watch", "outfit.rose-coat", "outfit.snow-robe", "outfit.stage", "outfit.white-tuxedo", "outfit.rose-gown", "outfit.night-lace", "outfit.petal-dress",
    "outfit.archmage", "outfit.shadow", "outfit.star-gown", "outfit.dragon-robe", "outfit.marshal", "outfit.paladin", "outfit.dragon-armor", "outfit.celestial",
    "outfit.racer", "outfit.swat", "outfit.astronaut", "outfit.chief", "outfit.harlequin", "outfit.emerald-gown", "outfit.moon-priest", "outfit.samurai",
    "outfit.mermaid", "outfit.frost-queen", "outfit.sun-emperor", "outfit.void-knight", "outfit.phoenix-robe",
    "hat.bandana", "hat.flower-crown", "hat.feather", "hat.top", "hat.witch", "hat.captain", "hat.rose-band", "hat.moon-pins", "hat.wisteria", "hat.crystal-tiara",
    "hat.plume-helm", "hat.royal-crown", "hat.fox-ears", "hat.bunny-ears", "hat.demon-horns", "hat.halo", "hat.swat-helmet", "hat.space-helmet", "hat.star-hood",
    "hat.antlers", "hat.bridal-veil", "hat.valkyrie", "hat.phoenix-pin", "hat.flame-crown", "hat.frost-crown", "hat.star-crown",
    "shoes.ribbon", "shoes.gold-greaves", "shoes.glass-heels", "shoes.winged-boots", "shoes.swat-boots", "shoes.jester-shoes", "shoes.flame-boots", "shoes.crystal-boots",
    "shoes.cloud-boots",
    "accessory.satchel", "accessory.police-radio", "accessory.gold-badge", "accessory.honor-sash", "accessory.fur-stole", "accessory.hip-flowers",
    "accessory.potion-belt", "accessory.balloon-bunch", "accessory.flower-lei", "accessory.retro-camera", "accessory.neck-headphones", "accessory.rainbow-scarf",
    "accessory.giant-ribbon",
    "back.bat-wings", "back.raven-wings", "back.fairy-wings", "back.butterfly-wings", "back.royal-mantle", "back.dragon-wings", "back.phoenix-wings", "back.fox-tails",
    "back.crescent-moon", "back.aurora-ribbon", "back.clockwork-wings", "back.cursed-chains", "back.seraph-wings", "back.crystal-wings", "back.demon-wings",
    "back.sun-wheel", "back.lotus-throne",
    "hand.star-wand", "hand.painted-fan", "hand.lace-parasol", "hand.lion-shield", "hand.holy-sword", "hand.moon-scythe", "hand.moon-staff", "hand.grimoire",
    "hand.crystal-bow", "hand.ember-sword", "hand.police-baton", "hand.riot-shield", "hand.frost-spear", "hand.royal-lance", "hand.phoenix-fan", "hand.spirit-orb",
    "hand.thunder-hammer", "hand.dark-greatsword",
    "pet.wisp", "pet.ghost", "pet.butterflies", "pet.owl", "pet.baby-dragon", "pet.fire-chick", "pet.star-ring", "pet.police-dog", "pet.police-drone", "pet.jade-turtle",
    "pet.griffin", "pet.spirit-trio", "pet.golden-carp", "pet.frost-wolf", "pet.crystal-fox", "pet.moon-jelly", "pet.shoulder-dragon",
    "effect.melody", "effect.butterflies", "effect.maple-storm", "effect.cherry-storm", "effect.gale", "effect.water-ring", "effect.constellation", "effect.gold-rain",
    "effect.inferno", "effect.azure-fire", "effect.violet-fire", "effect.jade-fire", "effect.blizzard", "effect.ice-crystals", "effect.fireworks", "effect.meteors",
    "effect.rose-sigil", "effect.moon-sigil", "effect.siren", "effect.sun-sigil", "effect.thunder", "effect.galaxy", "effect.heaven", "effect.spirit-swords",
    "effect.azure-dragon", "effect.golden-dragon", "effect.phoenix", "effect.black-hole", "effect.confetti", "effect.paw-prints", "effect.sky-lanterns", "effect.aurora",
    "effect.koi", "effect.ink-brush", "effect.sky-whale", "effect.light-wings", "effect.clock-of-ages", "effect.blossom-tree",
    "background.sea-palace", "background.star-deck", "background.firework-river", "background.grand-library", "background.haunted-manor", "background.mist-falls",
    "background.snow-village", "background.candy-hills", "background.bamboo-dawn", "background.sunset-rooftop", "background.cozy-room", "background.autumn-gate",
];
/** 상점에서 팔지 않고 상자에서만 나오는 모든 아이템 */
const PRIZES: readonly string[] = [
  ...SINGLES, ...BOXED_HAIR, ...STARLIT_HAIR, ...HAIR_KINDS.flatMap(([kind]) => hairOfKind(kind)), ...BOXED_LOOKS,
  ...THEME_SETS.flatMap(setPieces), ...[...RELICS, ...MASCOTS, ...HANGOUTS].map(([part]) => part.id),
];

/**
 * 랜덤 상자. 게임으로 모은 포인트로만 연다.
 * 상자는 부위로만 나눈다. 새 아이템은 칸에 맞는 상자에 저절로 들어가므로 상자를 더 만들지 않는다.
 * 이미 가진 아이템은 나오지 않으므로, 아이템 수만큼 열면 모두 모인다.
 */
export interface Box { id: string; name: string; summary: string; price: number; slots: readonly DressSlot[]; items: readonly string[] }
const box = (id: string, name: string, slots: readonly DressSlot[], summary: string): Box => ({ id, name, summary, price: 300, slots, items: PRIZES.filter((item) => slots.includes(findItem(item)!.slot)) });

export const BOXES: readonly Box[] = [
  box("hair", "머리 상자", ["hair"], "짧은 머리와 단발부터 양갈래, 땋은 머리, 여우 귀 머리까지 모든 머리가 들어 있어요"),
  box("face", "얼굴 상자", ["face", "glasses"], "하트 눈과 용의 눈, 안경과 가면, 머리에 통째로 쓰는 인형탈이 들어 있어요"),
  box("outfit", "의상 상자", ["outfit"], "드레스와 갑옷, 동물 잠옷과 특공대 제복처럼 한 벌로 입는 옷이 들어 있어요"),
  box("hat", "모자 상자", ["hat"], "왕관과 투구, 화관과 동물 두건처럼 머리에 쓰는 것이 들어 있어요"),
  box("feet", "신발·소품 상자", ["shoes", "accessory"], "날개 달린 부츠와 유리 구두, 목걸이와 가방처럼 차림을 마무리하는 것이 들어 있어요"),
  box("back", "등 장식 상자", ["back"], "빛나는 날개와 망토, 여우 꼬리처럼 등 뒤를 꾸미는 것이 들어 있어요"),
  box("hand", "무기 상자", ["hand"], "대검과 마법 지팡이, 부채와 꽃다발처럼 손에 드는 것이 들어 있어요"),
  box("pet", "친구 상자", ["pet"], "아기 용과 순찰견, 부엉이처럼 곁을 따라다니는 친구가 들어 있어요"),
  box("effect", "효과·배경 상자", ["effect", "background"], "하늘 고래와 용, 벚꽃처럼 몸을 감싸는 효과와 프로필 뒤에 펼치는 풍경이 들어 있어요"),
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
