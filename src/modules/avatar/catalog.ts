import type { AvatarSlot } from "./slots";
import * as b from "./body";
import * as z from "./beasts";
import * as c from "./coiffure";
import { effectsOf } from "./effects";
import { HAIRDOS } from "./hairdos";
import { LOOKS } from "./looks";
import * as f from "./finery";
import * as o2 from "./gala";
import * as g from "./classics";
import * as h from "./hair";
import * as n from "./held";
import * as o from "./outfits";
import * as p from "./pets";
import type { AvatarColors, AvatarLook, AvatarPart } from "./sprite";
import * as s from "./splendor";
import * as t from "./tresses";
import * as m from "./moods";
import { HANGOUTS, KEEPSAKES, MASCOTS, RELICS, THEME_SETS } from "./sets";
import * as w from "./wings";

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "mythic" | "limited";
export const RARITY_NAMES: Readonly<Record<Rarity, string>> = { common: "일반", uncommon: "고급", rare: "희귀", epic: "특급", mythic: "신화", limited: "한정" };
/** 그림이 있는 칸과 순서. 상점과 도감이 쓴다. */
export const DRAWN_SLOTS = [
  ["hair", "머리"], ["face", "얼굴"], ["outfit", "옷"], ["shoes", "신발"], ["hat", "모자"], ["glasses", "안경"], ["accessory", "소품"], ["back", "등 장식"], ["hand", "손에 든 것"], ["pet", "친구"], ["effect", "효과"], ["background", "배경"],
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
  /** 배경과 효과는 파츠 대신 backdrops.ts와 effects.ts에 같은 ID로 그린다. 칭호는 이름만 있다. */
  part?: AvatarPart;
}

const item = (part: AvatarPart, name: string, rarity: Rarity, price: number | null, stockLimit: number | null = null): CatalogItem =>
  ({ id: part.id, slot: part.slot as DressSlot, name, rarity, price, stockLimit, part });
const hair = (part: AvatarPart, name: string, hairColor: string, rarity: Rarity, price: number | null): CatalogItem => ({ ...item(part, name, rarity, price), hairColor });
const backdrop = (id: string, name: string, rarity: Rarity, price: number | null): CatalogItem => ({ id, slot: "background", name, rarity, price, stockLimit: null });

const effect = (id: string, name: string, rarity: Rarity, price: number | null = null): CatalogItem => ({ id: `effect.${id}`, slot: "effect", name, rarity, price, stockLimit: null });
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
  item(g.honeyPup, "꿀색 강아지", "rare", 900),
  item(g.snowBunny, "눈토끼", "rare", 900),
  item(g.chubbyPenguin, "목도리 펭귄", "rare", 900),
  item(f.catEars, "고양이 귀", "rare", 600),
  item(g.eyePatch, "검은 안대", "uncommon", 280),
  item(g.chainGlasses, "금사슬 안경", "uncommon", 320),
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
    [o2.hanbokDress, "꽃자수 한복", 900], [o2.scholarHanbok, "하늘빛 도포", 900], [g.jokduri, "족두리", 400], [f.gat, "구슬 갓", 400], [g.flowerShoes, "꽃신", 250], [n.silkLantern, "청사초롱", 350],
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
  item(g.moonPins, "달과 별 머리핀", "uncommon", null),
  item(f.orchidCrown, "등꽃 화관", "uncommon", null),
  item(f.masquerade, "무도회 가면", "uncommon", null),
  item(o2.roseGown, "장미 겹드레스", "rare", null),
  item(o2.nightLace, "밤의 레이스 드레스", "rare", null),
  item(o2.petalDress, "꽃잎 드레스", "rare", null),
  item(o2.archmageRobe, "대마법사의 옷", "rare", null),
  item(o2.shadowCloak, "그림자 망토", "rare", null),
  item(f.crystalTiara, "수정 티아라", "rare", null),
  item(g.plumeHelm, "붉은 깃 투구", "rare", null),
  item(g.goldGreaves, "황금 각반", "rare", null),
  item(g.glassHeels, "유리 구두", "rare", null),
  item(g.wingedBoots, "날개 장화", "rare", null),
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
  item(g.wispFlame, "푸른 도깨비불", "uncommon", null),
  item(g.littleGhost, "꼬마 유령", "uncommon", null),
  item(g.butterflies, "나비 떼", "uncommon", null),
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
  item(g.scholarOwl, "학자 부엉이", "rare", null),
  item(f.demonHorns, "붉은 뿔", "rare", null),
  item(f.foxMask, "여우 가면", "rare", null),
  item(w.dragonWings, "용의 날개", "epic", null),
  item(w.phoenixWings, "불새 날개", "epic", null),
  item(w.foxTails, "여섯 갈래 여우 꼬리", "epic", null),
  item(w.crescentMoon, "등 뒤의 초승달", "epic", null),
  item(n.emberSword, "타오르는 검", "epic", null),
  item(g.babyDragon, "아기 용", "epic", null),
  item(g.starPhoenix, "아기 불새", "epic", null),
  item(p.starRing, "별의 고리", "epic", null),
  item(f.halo, "후광", "epic", null),
  // ---- 움직이는 효과와 더 공들인 차림 ----
  // 상점
  effect("hearts", "떠오르는 하트", "uncommon", 600),
  effect("bubbles", "비눗방울", "uncommon", 600),
  effect("fireflies", "반딧불이", "uncommon", 600),
  effect("golden-aura", "황금빛 기운", "epic", 2400),
  item(z.ribbonTeddy, "리본 곰 인형", "rare", 900),
  item(z.cloudPuff, "꼬마 구름", "rare", 900),
  item(s.windScarf, "바람 타는 목도리", "rare", 700),
  item(s.silkBow, "푸른 비단 리본", "uncommon", 260),
  item(s.jewelNecklace, "붉은 보석 목걸이", "uncommon", 320),
  item(s.bellCollar, "방울 목띠", "uncommon", 260),
  item(s.headphones, "분홍 헤드폰", "rare", 600),
  item(s.chefHat, "요리사 모자", "uncommon", 260),
  item(s.chefCoat, "요리사 옷", "uncommon", 400),
  item(s.heartShades, "하트 안경", "uncommon", 300),
  item(s.goggles, "황동 고글", "uncommon", 300),
  item(s.bearSlippers, "곰 슬리퍼", "uncommon", 240),
  item(g.ballet, "발레 신발", "uncommon", 240),
  item(s.rollerSkates, "롤러스케이트", "rare", 500),
  item(n.teaLute, "나그네의 비파", "rare", 700),
  backdrop("background.police-street", "경찰서 앞 네거리", "rare", 800),
  backdrop("background.moon-temple", "달빛 신전", "epic", 1200),
  backdrop("background.volcano", "불의 산", "epic", 1200),
  // 설빔
  { ...item(s.tigerHanbok, "호랑이 저고리", "limited", 900), saleEndsAt: new Date("2027-03-01T00:00:00+09:00") },
  // 머리 상자
  hair(c.starBuns, "별 장식 똥머리", "#f0a8c8", "uncommon", null),
  hair(c.undercut, "붉은 뒷머리", "#33303f", "uncommon", null),
  hair(c.twinBraids, "꽃 땋은 양갈래", "#8f4a3a", "rare", null),
  hair(c.featherCut, "깃털 층진 머리", "#6a4a3e", "rare", null),
  hair(c.lionMane, "사자 갈기 머리", "#b8602c", "rare", null),
  hair(c.comet, "혜성 꼬리 머리", "#3f4f9c", "epic", null),
  hair(c.waterfall, "폭포수 긴 머리", "#3a5a9c", "epic", null),
  hair(c.frostPony, "서리 높은 묶음", "#6f9cd8", "epic", null),
  // 효과 상자
  effect("melody", "춤추는 음표", "uncommon"),
  effect("butterflies", "빛나는 나비 떼", "uncommon"),
  effect("maple-storm", "단풍 회오리", "uncommon"),
  effect("cherry-storm", "벚꽃 회오리", "uncommon"),
  effect("gale", "푸른 바람", "uncommon"),
  effect("water-ring", "물의 고리", "uncommon"),
  effect("constellation", "별자리", "uncommon"),
  effect("gold-rain", "금화 비", "uncommon"),
  effect("inferno", "타오르는 불길", "rare"),
  effect("azure-fire", "푸른 불길", "rare"),
  effect("violet-fire", "보랏빛 불길", "rare"),
  effect("jade-fire", "비취 불길", "rare"),
  effect("blizzard", "눈보라", "rare"),
  effect("ice-crystals", "얼음 수정", "rare"),
  effect("fireworks", "불꽃놀이", "rare"),
  effect("meteors", "쏟아지는 별똥별", "rare"),
  effect("rose-sigil", "장미 마법진", "rare"),
  effect("moon-sigil", "달의 마법진", "rare"),
  effect("siren", "순찰차 경광등", "rare"),
  effect("sun-sigil", "태양의 마법진", "epic"),
  effect("thunder", "번개", "epic"),
  effect("galaxy", "작은 은하", "epic"),
  effect("heaven", "하늘의 빛", "epic"),
  effect("spirit-swords", "맴도는 빛의 검", "epic"),
  effect("azure-dragon", "청룡", "epic"),
  effect("golden-dragon", "황룡", "epic"),
  effect("phoenix", "불새 강림", "epic"),
  effect("black-hole", "검은 별", "epic"),
  effect("confetti", "쏟아지는 색종이", "uncommon"),
  effect("paw-prints", "따라오는 발자국", "uncommon"),
  effect("sky-lanterns", "떠오르는 풍등", "rare"),
  effect("aurora", "오로라 장막", "rare"),
  effect("koi", "헤엄치는 비단잉어", "rare"),
  effect("ink-brush", "먹물 붓결", "rare"),
  effect("sky-whale", "하늘 고래", "epic"),
  effect("light-wings", "펼쳐지는 빛의 날개", "epic"),
  effect("clock-of-ages", "시간의 시계", "epic"),
  effect("blossom-tree", "피고 지는 벚나무", "epic"),
  // 출동 상자
  item(n.policeBaton, "경광봉", "uncommon", null),
  item(n.riotShield, "진압 방패", "uncommon", null),
  item(s.radioSet, "무전기와 수갑", "uncommon", null),
  item(s.goldBadge, "금빛 배지", "uncommon", null),
  item(s.swatBoots, "특공대 군화", "uncommon", null),
  item(s.racerSuit, "경주복", "uncommon", null),
  item(s.skullMask, "해골 마스크", "uncommon", null),
  item(s.honorSash, "훈장 어깨띠", "uncommon", null),
  item(s.swatGear, "특공대 장비", "rare", null),
  item(s.swatHelmet, "특공대 헬멧", "rare", null),
  item(s.visor, "빛나는 바이저", "rare", null),
  item(s.astronaut, "우주복", "rare", null),
  item(s.spaceHelmet, "우주 헬멧", "rare", null),
  item(z.patrolHound, "순찰견", "rare", null),
  item(s.chiefCoat, "서장의 외투", "epic", null),
  item(z.policeDrone, "순찰 드론", "epic", null),
  // 전설 상자
  item(s.furStole, "하얀 털목도리", "uncommon", null),
  item(s.hipFlowers, "허리 꽃 장식", "uncommon", null),
  item(s.potionBelt, "물약 허리띠", "uncommon", null),
  item(s.flowerPatch, "장미 안대", "uncommon", null),
  item(s.jokerShoes, "광대 신발", "uncommon", null),
  item(s.harlequin, "광대 옷", "uncommon", null),
  item(s.starHood, "별밤 두건", "uncommon", null),
  item(z.jadeTurtle, "비취 거북", "uncommon", null),
  item(w.auroraRibbon, "오로라 비단 띠", "rare", null),
  item(w.clockworkWings, "태엽 날개", "rare", null),
  item(w.cursedChains, "저주받은 사슬", "rare", null),
  item(n.frostSpear, "서리 창", "rare", null),
  item(n.royalLance, "왕실 기사창", "rare", null),
  item(n.phoenixFan, "불새 깃 부채", "rare", null),
  item(n.spiritOrb, "정령 구슬", "rare", null),
  item(s.emeraldGown, "에메랄드 드레스", "rare", null),
  item(s.moonPriest, "달 사제복", "rare", null),
  item(s.samuraiPlate, "붉은 무사 갑옷", "rare", null),
  item(s.mermaidDress, "인어 드레스", "rare", null),
  item(s.antlers, "꽃사슴 뿔", "rare", null),
  item(s.bridalVeil, "하얀 면사포", "rare", null),
  item(s.valkyrieHelm, "날개 투구", "rare", null),
  item(s.phoenixPin, "불새 비녀", "rare", null),
  item(s.crystalMask, "수정 가면", "rare", null),
  item(s.flameBoots, "불꽃 장화", "rare", null),
  item(s.crystalBoots, "수정 장화", "rare", null),
  item(s.cloudBoots, "구름 신발", "rare", null),
  item(z.babyGriffin, "아기 그리핀", "rare", null),
  item(z.spiritTrio, "세 정령", "rare", null),
  item(z.goldenCarp, "하늘 금붕어", "rare", null),
  item(w.seraphWings, "여섯 장 빛의 날개", "epic", null),
  item(w.crystalWings, "수정 날개", "epic", null),
  item(w.demonWings, "마왕의 날개", "epic", null),
  item(w.sunWheel, "태양 바퀴", "epic", null),
  item(w.lotusThrone, "연꽃 후광", "epic", null),
  item(n.thunderHammer, "천둥 망치", "epic", null),
  item(n.darkGreatsword, "어둠의 대검", "epic", null),
  item(s.frostQueen, "얼음 여왕의 드레스", "epic", null),
  item(s.sunEmperor, "태양 황제의 예복", "epic", null),
  item(s.voidKnight, "심연의 기사 갑옷", "epic", null),
  item(s.phoenixRobe, "불새의 예복", "epic", null),
  item(s.flameCrown, "불꽃 왕관", "epic", null),
  item(s.frostCrown, "얼음 왕관", "epic", null),
  item(s.starCrown, "별이 도는 관", "epic", null),
  item(z.frostWolf, "서리 늑대", "epic", null),
  item(z.crystalFox, "수정 여우", "epic", null),
  item(z.moonJelly, "달 해파리", "epic", null),
  item(z.shoulderDragon, "어깨 위의 용", "epic", null),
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
  title("title.courier", "마을의 우체부", "epic"),
  title("title.neighbor", "모두의 이웃", "epic"),
  title("title.founder", "개장 공신", "limited"),
  title("title.yut-master", "설날 윷꾼", "limited"),
  backdrop("background.harbor", "노을 항구", "uncommon", 400),
  backdrop("background.star-hill", "별빛 언덕", "rare", 600),
  backdrop("background.lantern-alley", "등불 골목", "rare", 700),
  hair(t.mohawk, "벼슬 머리", "#2c7ca8", "epic", null),
  hair(t.flowerHalo, "꽃을 두른 땋은 머리", "#7b4a34", "rare", null),
  hair(t.spaceDrops, "고리 두 개 머리", "#6c98d8", "rare", null),
  hair(t.sideBraid, "옆으로 땋은 머리", "#8a5a3c", "uncommon", null),
  hair(t.quiff, "한껏 세운 앞머리", "#4c5890", "uncommon", null),
  hair(t.oceanWaves, "바다로 번지는 머리", "#3c3450", "epic", null),
  hair(t.ribbonTwins, "큰 리본 양갈래", "#33303f", "epic", null),
  hair(t.starBob, "별빛 단발", "#c47a80", "rare", null),
  hair(t.warlordKnot, "비녀 지른 상투", "#b8402c", "rare", null),
  hair(t.flameHair, "들불 머리", "#8c6cc0", "epic", null),
  hair(t.afro, "뭉게뭉게 곱슬", "#a84456", "rare", null),
  hair(t.icicle, "고드름 머리", "#3c4058", "epic", null),
  hair(t.butterflyClips, "나비 집게 머리", "#e0b060", "uncommon", null),
  hair(t.twoTone, "반반 머리", "#2c2838", "uncommon", null),
  // 미용실의 머리
  ...HAIRDOS.map((d) => hair(d.part, d.name, d.color, d.rarity, d.price)),
  // 성형외과의 얼굴
  ...LOOKS.map((l) => item(l.part, l.name, l.rarity, l.price)),
  // 세트 상자의 아이템. 이름과 등급은 sets 폴더에 그림과 함께 있다.
  // 표정과 풍경 상자
  item(m.heartEyes, "사랑에 빠진 눈", "rare", null),
  item(m.tearyEyes, "울먹이는 눈", "uncommon", null),
  item(m.furiousFace, "화가 난 얼굴", "uncommon", null),
  item(m.dizzyFace, "빙글빙글 어지러운 얼굴", "uncommon", null),
  item(m.starEyes, "별을 담은 눈", "rare", null),
  item(m.smugFace, "의기양양한 얼굴", "uncommon", null),
  item(m.blankStare, "넋이 나간 얼굴", "uncommon", null),
  item(m.tongueOut, "혀를 쏙 내민 얼굴", "uncommon", null),
  item(m.freckles, "주근깨 미소", "uncommon", null),
  item(m.sereneLashes, "긴 속눈썹 감은 눈", "uncommon", null),
  item(m.rainbowEyes, "무지갯빛 눈", "rare", null),
  item(m.lightningEyes, "푸르게 빛나는 눈", "epic", null),
  item(m.abyssEyes, "심연의 눈", "epic", null),
  item(m.emberEyes, "타오르는 눈", "epic", null),
  item(m.pixelShades, "네모난 선글라스", "rare", null),
  item(m.paperGlasses, "빨강 파랑 입체 안경", "uncommon", null),
  item(m.dreamGoggles, "꿈을 보는 고글", "rare", null),
  item(m.bubblegum, "풍선껌", "rare", null),
  item(m.lipRose, "입에 문 장미", "uncommon", null),
  item(m.noseBandage, "개구쟁이 반창고", "uncommon", null),
  item(m.balloonBunch, "두둥실 풍선 다발", "epic", null),
  item(m.flowerLei, "꽃목걸이", "uncommon", null),
  item(m.retroCamera, "목에 건 사진기", "uncommon", null),
  item(m.neckHeadphones, "목에 건 헤드폰", "rare", null),
  item(m.rainbowScarf, "무지개 뜨개 목도리", "uncommon", null),
  item(m.wishRibbon, "몸보다 큰 리본", "rare", null),
  backdrop("background.sea-palace", "바닷속 궁전", "epic", null),
  backdrop("background.star-deck", "별 사이의 관측실", "epic", null),
  backdrop("background.firework-river", "불꽃놀이 강변", "epic", null),
  backdrop("background.grand-library", "끝없는 서재", "rare", null),
  backdrop("background.haunted-manor", "유령 저택", "rare", null),
  backdrop("background.mist-falls", "무지개 폭포", "rare", null),
  backdrop("background.snow-village", "눈 내린 마을", "rare", null),
  backdrop("background.candy-hills", "사탕 언덕", "rare", null),
  backdrop("background.bamboo-dawn", "대숲의 아침", "uncommon", null),
  backdrop("background.sunset-rooftop", "노을 지는 옥상", "uncommon", null),
  backdrop("background.cozy-room", "벽난로가 있는 방", "uncommon", null),
  backdrop("background.autumn-gate", "단풍 든 홍살문", "uncommon", null),
  ...THEME_SETS.flatMap(({ effect: e }) => (e ? [effect(e[0].slice("effect.".length), e[1], "mythic")] : [])),
  ...[...THEME_SETS.flatMap((set) => set.pieces), ...RELICS, ...MASCOTS, ...HANGOUTS, ...KEEPSAKES].map(([part, name, rarity, color]) => (color ? hair(part, name, color, rarity, null) : item(part, name, rarity, null))),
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

/** 주민만 쓰는 살색과 눈 색 */
const toneIn = (look: readonly string[], kind: "skin" | "eyes") => look.find((e) => e.startsWith(`${kind}:`))?.slice(kind.length + 1) ?? DEFAULT_COLORS[kind];

/** 모습을 그릴 수 있는 파츠와 색으로 바꾼다. 그림이 없는 ID는 건너뛴다. */
export function lookFromItems(look: readonly string[]): AvatarLook {
  return { parts: [b.base, ...look.flatMap((id) => findItem(id)?.part ?? [])], colors: { hair: hairColorOf(look), skin: toneIn(look, "skin"), eyes: toneIn(look, "eyes"), main: dyeIn(look, "main"), sub: dyeIn(look, "sub") }, effects: effectsOf(isMasked(look) ? look.filter((id) => !["hair", "face"].includes(findItem(id)?.slot ?? "")) : look) };
}

const encloses = (id: string) => !!findItem(id)?.part?.encloses;
/** 머리를 통째로 감싸는 탈을 썼는지. 머리카락과 얼굴이 보이지 않는다. */
export const isMasked = (look: readonly string[]) => look.some(encloses);
export const withoutMask = (look: readonly string[]) => look.filter((id) => !encloses(id));

export const titleOf = (itemIds: readonly string[]) => itemIds.map(findItem).find((i) => i?.slot === "title")?.name;
export const backdropOf = (itemIds: readonly string[]) => itemIds.find((id) => findItem(id)?.slot === "background");

/** 몸 밖으로 넓게 펼쳐지는 칸 */
const WIDE: ReadonlySet<string> = new Set(["back", "hand", "pet", "effect"]);
export const isWide = (slot: string) => WIDE.has(slot);
/** 펼쳐지는 것을 뺀 모습. 작은 그림과 아이템 목록에 쓴다. */
export const slimLook = (look: readonly string[]) => look.filter((id) => !isWide(findItem(id)?.slot ?? ""));

/** 같은 칸의 아이템을 바꿔 입은 모습. 옷을 갈아입으면 새 옷은 원래 색으로 보인다. */
export function wearItem(itemIds: readonly string[], id: string): string[] {
  if (itemIds.includes(id)) return [...itemIds];
  const slot = findItem(id)?.slot;
  return [...(slot === "outfit" ? withoutDyes(itemIds) : itemIds).filter((other) => findItem(other)?.slot !== slot), id];
}
