import type { AvatarSlot } from "./slots";
import * as b from "./body";
import * as c from "./coiffure";
import * as f from "./finery";
import * as o2 from "./gala";
import * as g from "./gear";
import * as h from "./hair";
import * as n from "./held";
import * as o from "./outfits";
import * as p from "./pets";
import type { AvatarColors, AvatarLook, AvatarPart } from "./sprite";
import * as w from "./wings";

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "limited";
export const RARITY_NAMES: Readonly<Record<Rarity, string>> = { common: "일반", uncommon: "고급", rare: "희귀", epic: "특급", limited: "한정" };
/** 그림이 있는 칸과 순서. 상점과 도감이 쓴다. */
export const DRAWN_SLOTS = [
  ["hair", "머리"], ["face", "얼굴"], ["outfit", "옷"], ["shoes", "신발"], ["hat", "모자"], ["glasses", "안경"], ["accessory", "소품"], ["back", "등 장식"], ["hand", "손에 든 것"], ["pet", "친구"], ["background", "배경"],
] as const satisfies readonly (readonly [AvatarSlot, string])[];
/** 의상실에서는 칭호도 고른다. */
export const DRESS_SLOTS = [...DRAWN_SLOTS, ["title", "칭호"]] as const satisfies readonly (readonly [AvatarSlot, string])[];
export type DressSlot = (typeof DRESS_SLOTS)[number][0];

export interface CatalogItem {
  id: string;
  slot: DressSlot;
  name: string;
  rarity: Rarity;
  /** null이면 상점에서 팔지 않는다. */
  price: number | null;
  stockLimit: number | null;
  /** 이때부터 팔지 않는다. */
  saleEndsAt?: Date;
  /** 머리색을 정하지 않았을 때의 색. 머리에만 있다. */
  hairColor?: string;
  /** 배경은 파츠 대신 backdrops.ts에 같은 ID로 그린다. 칭호는 이름만 있다. */
  part?: AvatarPart;
}

const item = (part: AvatarPart, name: string, rarity: Rarity, price: number | null, stockLimit: number | null = null): CatalogItem =>
  ({ id: part.id, slot: part.slot as DressSlot, name, rarity, price, stockLimit, part });
const hair = (part: AvatarPart, name: string, hairColor: string, rarity: Rarity, price: number | null): CatalogItem => ({ ...item(part, name, rarity, price), hairColor });
const backdrop = (id: string, name: string, rarity: Rarity, price: number | null): CatalogItem => ({ id, slot: "background", name, rarity, price, stockLimit: null });

const title = (id: string, name: string, rarity: Rarity): CatalogItem => ({ id, slot: "title", name, rarity, price: null, stockLimit: null });

/** 모두가 처음부터 가지는 머리. 스타일 이름은 고르기 쉽게 나눈 것일 뿐이고 누구나 무엇이든 쓸 수 있다. */
export const STARTER_HAIR_GROUPS = [
  { title: "남자 머리", items: [
    hair(h.shortHair, "단정한 짧은 머리", "#7b4634", "common", null),
    hair(h.partedShort, "가르마 머리", "#2f2b3d", "common", null),
    hair(h.sweptShort, "넘긴 앞머리", "#a4603a", "common", null),
    hair(h.cropHair, "짧게 친 머리", "#4a3530", "common", null),
    hair(h.messyHair, "헝클어진 머리", "#4a5578", "common", null),
    hair(h.bowlHair, "바가지 머리", "#c08a4a", "common", null),
  ] },
  { title: "여자 머리", items: [
    hair(h.inkBob, "단발", "#3a3b5c", "common", null),
    hair(h.waveBob, "물결 단발", "#d5a45a", "common", null),
    hair(h.longParted, "가르마 긴 머리", "#5b3a34", "common", null),
    hair(h.layered, "층진 머리", "#8f4a3a", "common", null),
    hair(h.sideTail, "옆으로 묶은 머리", "#b0683c", "common", null),
    hair(h.tuckedBob, "귀 뒤로 넘긴 단발", "#6a4a6e", "common", null),
  ] },
] as const;
export const STARTER_HAIR: readonly CatalogItem[] = STARTER_HAIR_GROUPS.flatMap((group) => [...group.items]);
/** 첫 입장 때 고르는 옷. 고른 하나만 받고 나머지는 상점에서 살 수 있다. */
export const STARTER_OUTFITS = [item(o.patrolCoat, "순찰복", "common", 150), item(o.patrolSkirt, "순찰 치마 제복", "common", 150), item(o.townCoat, "마을 외투", "common", 150), item(o.forestCoat, "숲지기 외투", "common", 150), item(o.blackCoat, "검은 금단 외투", "common", 150), item(o.violetTraveler, "보라 여행복", "common", 150), item(o.greenMantle, "초록 망토 차림", "common", 150)] as const;
export const STARTER_HAT = item(g.patrolCap, "순찰모", "common", null);
/** 모두가 받는 것. */
export const STARTER_BASICS = [item(b.calmFace, "차분한 얼굴", "common", null), item(g.boots, "가죽 장화", "common", null), STARTER_HAT] as const;

/** 모든 아이템의 원본. DB 시드, 의상실, 상점이 이 목록에서 나온다. 판매 여부와 재고는 DB가 정한다. */
export const ITEMS: readonly CatalogItem[] = [
  ...STARTER_HAIR,
  ...STARTER_OUTFITS,
  ...STARTER_BASICS,
  hair(h.ponytail, "높이 묶은 머리", "#ad5c42", "uncommon", 300),
  hair(h.cloudCurls, "구름 곱슬", "#c47a80", "rare", 650),
  hair(h.silverLong, "아주 긴 생머리", "#bcc3d6", "rare", 700),
  item(b.smileFace, "웃는 얼굴", "common", 100),
  item(b.sleepyFace, "졸린 얼굴", "common", 100),
  item(b.winkFace, "눈 찡긋", "uncommon", 240),
  item(b.sharpFace, "날카로운 눈매", "uncommon", 240),
  item(b.brightFace, "초롱초롱한 눈", "uncommon", 240),
  item(o.raincoat, "빗길 우비", "uncommon", 350),
  item(o.bakerApron, "빵집 앞치마", "uncommon", 350),
  item(o.knitSweater, "겨울 스웨터", "uncommon", 400),
  item(o.ceremonyCoat, "의전 예복", "epic", 1600),
  item(g.canvasShoes, "캔버스화", "common", 120),
  item(g.rainBoots, "노란 장화", "uncommon", 220),
  item(g.furBoots, "털 장화", "uncommon", 260),
  item(g.strawHat, "밀짚모자", "uncommon", 280),
  item(g.woolBeanie, "방울 털모자", "uncommon", 280),
  item(g.mushroomHat, "버섯 모자", "rare", 800),
  item(g.roundGlasses, "동그란 안경", "common", 150),
  item(g.sunglasses, "검은 안경", "uncommon", 260),
  item(g.monocle, "외알 안경", "rare", 600),
  item(g.redScarf, "붉은 목도리", "uncommon", 240),
  item(g.patrolLantern, "순찰 등불", "rare", 550),
  item(g.villageCat, "마을 고양이", "epic", 1800),
  item(g.starCape, "별밤 망토", "limited", 1200, 50),
  { ...item(g.nightCap, "겨울밤 고깔", "limited", 500), saleEndsAt: new Date("2027-03-01T00:00:00+09:00") },
  // 상자에서만 나온다. 목록은 boxes.ts에 있다.
  hair(h.slickBack, "뒤로 넘긴 머리", "#33303f", "uncommon", null),
  hair(h.lowTail, "낮게 묶은 머리", "#5b4038", "uncommon", null),
  hair(h.halfUp, "리본 반묶음", "#a8704a", "uncommon", null),
  hair(h.braidHair, "땋은 머리", "#c08a4a", "uncommon", null),
  hair(h.bunHair, "양쪽 똥머리", "#3f3444", "rare", null),
  hair(h.wolfCut, "늑대 머리", "#8a93b0", "rare", null),
  hair(h.twinTails, "양갈래 머리", "#e0b060", "rare", null),
  hair(h.spikyHair, "뾰족 머리", "#b8483c", "rare", null),
  hair(h.flowingLong, "바람 타는 긴 머리", "#d8c8a0", "epic", null),
  hair(h.princessWaves, "꽃을 꽂은 물결 머리", "#d98a9a", "epic", null),
  item(o.scoutVest, "척후병 조끼", "uncommon", null),
  item(o.corsair, "항구 모험복", "rare", null),
  item(o.knightPlate, "기사 갑옷", "epic", null),
  item(g.bandana, "자두색 두건", "uncommon", null),
  item(o.merchantVest, "떠돌이 상인 조끼", "uncommon", null),
  item(o.festivalDress, "축제 치마", "uncommon", null),
  item(o.scholarRobe, "학자의 옷", "uncommon", null),
  item(o.detectiveCoat, "탐정 외투", "rare", null),
  item(o.teaDress, "찻집 드레스", "rare", null),
  item(o.nightWatch, "야경꾼 망토", "rare", null),
  item(o.roseCoat, "장미 예복", "epic", null),
  item(o.snowRobe, "눈꽃 예복", "epic", null),
  item(g.flowerCrown, "들꽃 화관", "uncommon", null),
  item(g.featherHat, "깃털 모자", "rare", null),
  item(g.topHat, "신사 모자", "rare", null),
  item(g.ribbonShoes, "리본 구두", "uncommon", null),
  item(g.satchel, "가죽 가방", "uncommon", null),
  // ---- 화려한 꾸미기 ----
  // 상점: 칸마다 바로 살 수 있는 것을 하나씩은 둔다.
  item(w.angelWings, "천사 날개", "epic", 2500),
  item(w.grandRibbon, "커다란 등 리본", "uncommon", 450),
  item(n.roseBouquet, "장미 꽃다발", "uncommon", 400),
  item(p.honeyPup, "꿀색 강아지", "rare", 900),
  item(p.snowBunny, "눈토끼", "rare", 900),
  item(p.chubbyPenguin, "목도리 펭귄", "rare", 900),
  item(f.catEars, "고양이 귀", "rare", 600),
  item(f.eyePatch, "검은 안대", "uncommon", 280),
  item(f.chainGlasses, "금사슬 안경", "uncommon", 320),
  item(f.laceBoots, "끈 묶은 긴 장화", "uncommon", 300),
  item(f.oddEyes, "짝짝이 눈동자", "rare", 500),
  item(f.rubyEyes, "붉은 눈과 송곳니", "rare", 500),
  item(f.starryEyes, "별이 담긴 눈", "rare", 500),
  item(f.shyFace, "발그레한 얼굴", "uncommon", 260),
  item(f.catGrin, "고양이 웃음", "uncommon", 260),
  backdrop("background.cherry-pavilion", "벚꽃 누각", "epic", 1200),
  backdrop("background.throne-hall", "대연회장", "epic", 1200),
  backdrop("background.aurora", "빛 커튼 설원", "rare", 800),
  backdrop("background.flower-hill", "풍차 꽃 언덕", "rare", 700),
  backdrop("background.sky-isles", "구름 위의 섬", "epic", 1200),
  // 설빔. 2월 말까지 판다.
  ...([
    [o2.hanbokDress, "꽃자수 한복", 900], [o2.scholarHanbok, "하늘빛 도포", 900], [f.jokduri, "족두리", 400], [f.gat, "구슬 갓", 400], [f.flowerShoes, "꽃신", 250], [n.silkLantern, "청사초롱", 350],
  ] as const).map(([part, name, price]): CatalogItem => ({ ...item(part, name, "limited", price), saleEndsAt: new Date("2027-03-01T00:00:00+09:00") })),
  // 머리 상자
  hair(c.warriorTail, "무사의 높은 묶음", "#33303f", "uncommon", null),
  hair(c.pompadour, "크게 올린 머리", "#8a4a34", "uncommon", null),
  hair(c.knotLong, "비녀 꽂은 상투 머리", "#4a5578", "uncommon", null),
  hair(c.pinnedBun, "쪽진 머리", "#2f2b3d", "uncommon", null),
  hair(c.drillTails, "소라 양갈래", "#e0b060", "rare", null),
  hair(c.princessCut, "보라 끝 공주 머리", "#33303f", "rare", null),
  hair(c.emberTips, "불씨 끝머리", "#7f2f34", "rare", null),
  hair(c.mermaidBraid, "조개 땋은 머리", "#4f8fa8", "rare", null),
  hair(c.auroraHair, "노을 번지는 물결 머리", "#7f6bb8", "epic", null),
  hair(c.crownBraid, "꽃 왕관 땋은 머리", "#a8704a", "epic", null),
  // 예복 상자
  item(o2.stageIdol, "무대 의상", "uncommon", null),
  item(o2.whiteTuxedo, "하얀 연미복", "uncommon", null),
  item(f.witchHat, "별 달린 고깔모자", "uncommon", null),
  item(f.captainHat, "선장 모자", "uncommon", null),
  item(f.roseBand, "장미 머리띠", "uncommon", null),
  item(f.moonPins, "달과 별 머리핀", "uncommon", null),
  item(f.orchidCrown, "등꽃 화관", "uncommon", null),
  item(f.masquerade, "무도회 가면", "uncommon", null),
  item(o2.roseGown, "장미 겹드레스", "rare", null),
  item(o2.nightLace, "밤의 레이스 드레스", "rare", null),
  item(o2.petalDress, "꽃잎 드레스", "rare", null),
  item(o2.archmageRobe, "대마법사의 옷", "rare", null),
  item(o2.shadowCloak, "그림자 망토", "rare", null),
  item(f.crystalTiara, "수정 티아라", "rare", null),
  item(f.plumeHelm, "붉은 깃 투구", "rare", null),
  item(f.goldGreaves, "황금 각반", "rare", null),
  item(f.glassHeels, "유리 구두", "rare", null),
  item(f.wingedBoots, "날개 장화", "rare", null),
  item(o2.starGown, "별밤 무도회 드레스", "epic", null),
  item(o2.dragonRobe, "곤룡포", "epic", null),
  item(o2.marshalUniform, "총감 정복", "epic", null),
  item(o2.paladinPlate, "성기사 갑옷", "epic", null),
  item(o2.dragonArmor, "불씨 용갑", "epic", null),
  item(o2.celestialRobe, "비단 날개옷", "epic", null),
  item(f.royalCrown, "보석 왕관", "epic", null),
  // 보물 상자
  item(w.batWings, "꼬마 악마 날개", "uncommon", null),
  item(n.starWand, "별 지팡이", "uncommon", null),
  item(n.paintedFan, "매화 부채", "uncommon", null),
  item(n.laceParasol, "레이스 양산", "uncommon", null),
  item(n.lionShield, "별 문장 방패", "uncommon", null),
  item(p.wispFlame, "푸른 도깨비불", "uncommon", null),
  item(p.littleGhost, "꼬마 유령", "uncommon", null),
  item(p.butterflies, "나비 떼", "uncommon", null),
  item(f.foxEars, "여우 귀", "uncommon", null),
  item(f.bunnyEars, "토끼 귀 머리띠", "uncommon", null),
  item(f.starShades, "별 안경", "uncommon", null),
  item(w.ravenWings, "밤까마귀 날개", "rare", null),
  item(w.fairyWings, "요정 날개", "rare", null),
  item(w.swallowtail, "나비 날개", "rare", null),
  item(w.royalMantle, "대례 망토", "rare", null),
  item(n.holySword, "푸른 성검", "rare", null),
  item(n.greatScythe, "초승달 낫", "rare", null),
  item(n.moonStaff, "달의 지팡이", "rare", null),
  item(n.grimoire, "떠 있는 마법서", "rare", null),
  item(n.crystalBow, "수정 활", "rare", null),
  item(p.scholarOwl, "학자 부엉이", "rare", null),
  item(f.demonHorns, "붉은 뿔", "rare", null),
  item(f.foxMask, "여우 가면", "rare", null),
  item(w.dragonWings, "용의 날개", "epic", null),
  item(w.phoenixWings, "불새 날개", "epic", null),
  item(w.foxTails, "여섯 갈래 여우 꼬리", "epic", null),
  item(w.crescentMoon, "등 뒤의 초승달", "epic", null),
  item(n.emberSword, "타오르는 검", "epic", null),
  item(p.babyDragon, "아기 용", "epic", null),
  item(p.starPhoenix, "아기 불새", "epic", null),
  item(p.starRing, "별의 고리", "epic", null),
  item(f.halo, "후광", "epic", null),
  // 업적으로만 얻는다.
  item(g.laurel, "금빛 월계관", "epic", null),
  backdrop("background.clock-tower", "시계탑 꼭대기", "epic", null),
  title("title.rookie", "새내기 순찰대원", "common"),
  title("title.steady", "성실한 발걸음", "uncommon"),
  title("title.regular", "오락실 단골", "rare"),
  title("title.trusted", "믿음직한 동료", "rare"),
  title("title.stylish", "마을의 멋쟁이", "rare"),
  title("title.merger", "합치기의 달인", "epic"),
  title("title.sweeper", "지뢰 전문가", "epic"),
  title("title.lightning", "번개 손", "rare"),
  backdrop("background.harbor", "노을 항구", "uncommon", 400),
  backdrop("background.star-hill", "별빛 언덕", "rare", 600),
  backdrop("background.lantern-alley", "등불 골목", "rare", 700),
];

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const findItem = (id: string) => BY_ID.get(id);

/**
 * 모습은 입은 아이템 ID의 목록이다. 회원이 직접 정한 색도 함께 들어 있다.
 * 머리색은 "#rrggbb", 옷의 주 색상과 부 색상은 "main:#rrggbb"와 "sub:#rrggbb"다.
 * 그래서 광장, 프로필, 전당, 게임이 모두 같은 목록 하나만 주고받는다.
 */
export const HAIR_COLOR = /^#[0-9a-f]{6}$/;
const isColor = (entry: string) => HAIR_COLOR.test(entry);
export const DEFAULT_COLORS: AvatarColors = { hair: "#7b4634", eyes: "#3f6fae", skin: "#f3c48f" };

/** 직접 정한 머리색. 없으면 그 머리 모양의 원래 색. */
export const hairColorOf = (look: readonly string[]) => look.find(isColor) ?? look.map(findItem).find((i) => i?.hairColor)?.hairColor ?? DEFAULT_COLORS.hair;
export const withHairColor = (look: readonly string[], color: string | null) => [...look.filter((entry) => !isColor(entry)), ...(color ? [color] : [])];

/** 옷의 주 색상과 부 색상 */
export const DYES = ["main", "sub"] as const;
export type Dye = (typeof DYES)[number];
const DYE = /^(main|sub):#[0-9a-f]{6}$/;
export const isDye = (entry: string) => DYE.test(entry);
export const dyeIn = (look: readonly string[], dye: Dye) => look.find((e) => isDye(e) && e.startsWith(dye))?.slice(dye.length + 1);
/** 지금 보이는 색. 직접 정하지 않았으면 그 옷의 원래 색. */
export const dyeOf = (look: readonly string[], dye: Dye): string | undefined => {
  const part = look.map(findItem).find((i) => i?.slot === "outfit")?.part;
  return part && "draw" in part && part.dye ? (dyeIn(look, dye) ?? part.dye[dye]) : undefined;
};
export const withDye = (look: readonly string[], dye: Dye, color: string) => [...look.filter((e) => !(isDye(e) && e.startsWith(dye))), `${dye}:${color}`];
export const withoutDyes = (look: readonly string[]) => look.filter((e) => !isDye(e));
/** DB에 따로 둔 색을 모습 목록에 넣을 모양으로 바꾼다. */
export const colorEntries = (c: { hairColor: string | null; outfitMain: string | null; outfitSub: string | null }) => [...(c.hairColor ? [c.hairColor] : []), ...(c.outfitMain ? [`main:${c.outfitMain}`] : []), ...(c.outfitSub ? [`sub:${c.outfitSub}`] : [])];

/** 모습을 그릴 수 있는 파츠와 색으로 바꾼다. 그림이 없는 ID는 건너뛴다. */
export function lookFromItems(look: readonly string[]): AvatarLook {
  return { parts: [b.base, ...look.flatMap((id) => findItem(id)?.part ?? [])], colors: { ...DEFAULT_COLORS, hair: hairColorOf(look), main: dyeIn(look, "main"), sub: dyeIn(look, "sub") } };
}

/** 광장 주민의 모습 */
export const TOWNSFOLK_LOOKS: readonly AvatarLook[] = [
  { parts: [b.base, b.calmFace, o.teaDress, g.boots, h.waveBob], colors: { hair: "#d5a45a", eyes: "#5fa85a", skin: "#f3c48f" } },
  { parts: [b.base, b.calmFace, o.merchantVest, g.boots, h.lowTail, g.roundGlasses], colors: { hair: "#3a3b5c", eyes: "#b0703a", skin: "#d99a62" } },
];

export const titleOf = (itemIds: readonly string[]) => itemIds.map(findItem).find((i) => i?.slot === "title")?.name;
export const backdropOf = (itemIds: readonly string[]) => itemIds.find((id) => findItem(id)?.slot === "background");

/** 같은 칸의 아이템을 바꿔 입은 모습. 옷을 갈아입으면 새 옷은 원래 색으로 보인다. */
export function wearItem(itemIds: readonly string[], id: string): string[] {
  if (itemIds.includes(id)) return [...itemIds];
  const slot = findItem(id)?.slot;
  return [...(slot === "outfit" ? withoutDyes(itemIds) : itemIds).filter((other) => findItem(other)?.slot !== slot), id];
}
