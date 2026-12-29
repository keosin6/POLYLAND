import { ADVENTURE } from "./adventure";
import { BALL } from "./ball";
import { CRITTER } from "./critter";
import { DIVINE } from "./divine";
import { DESSERT } from "./dessert";
import { FABLE } from "./fable";
import { FOLKLORE } from "./folklore";
import { HANGOUT_SETS, HANGOUTS } from "./hangout";
import { STROLL_SETS } from "./stroll";
import { KEEPSAKES } from "./keepsakes";
import type { ThemeSet } from "./kit";
import { MACHINE } from "./machine";
import { MASCOT_SETS, MASCOTS } from "./mascot";
import { MYTH } from "./myth";
import { NATURE } from "./nature";
import { NIGHT } from "./night";
import { PATROL } from "./patrol";
import { RELICS } from "./relics";
import { SEASON } from "./season";
import { STREET } from "./street";
import { WUXIA } from "./wuxia";

export type { ThemeSet } from "./kit";
interface SetBox { id: string; name: string; summary: string; sets: readonly ThemeSet[] }
/** 세트로만 채운 상자. 여기 적힌 세트의 아이템은 그 상자에서만 나온다. */
export const SET_BOXES: readonly SetBox[] = [
  { id: "season", name: "사계절 상자", summary: "벚꽃 나들이부터 여름 바닷가, 성탄과 설날 아침까지 철마다 입는 차림이에요", sets: [...SEASON, DIVINE.spring] },
  { id: "critter", name: "동물 잠옷 상자", summary: "공룡, 상어, 판다, 유니콘처럼 머리부터 꼬리까지 동물이 되는 잠옷이에요", sets: CRITTER },
  { id: "myth", name: "신들의 상자", summary: "천둥의 신과 바다의 왕, 숲의 수호신처럼 가장 웅장한 차림이에요", sets: [...MYTH, DIVINE.solar] },
  { id: "folklore", name: "설화 상자", summary: "도깨비와 용궁, 달토끼처럼 옛이야기에서 나온 차림이에요", sets: [...FOLKLORE, DIVINE.abyss] },
  { id: "night", name: "달밤 상자", summary: "백작과 거미 여왕, 호박 유령처럼 밤에 어울리는 차림이에요", sets: [...NIGHT, DIVINE.lunar] },
  { id: "machine", name: "태엽 도시 상자", summary: "증기 기관사와 강화복, 우주 탐사대가 쓰는 장비예요", sets: [...MACHINE, DIVINE.astral] },
  { id: "fable", name: "동화 상자", summary: "티파티와 태엽 인형, 과자 나라처럼 동화책을 펼친 차림이에요", sets: FABLE },
  { id: "nature", name: "숲속 상자", summary: "꽃의 정령과 꿀벌, 사막과 눈의 나라에서 온 차림이에요", sets: NATURE },
  { id: "adventure", name: "모험가 상자", summary: "해적과 마술사, 보안관, 용을 쫓는 기사의 차림이에요", sets: ADVENTURE },
  { id: "wuxia", name: "강호 상자", summary: "하늘을 도는 일곱 검과 거대 수리검, 팔괘진을 펼치는 무림 고수의 차림이에요", sets: WUXIA },
  { id: "dessert", name: "디저트 상자", summary: "딸기 케이크와 멜론 소다, 붕어빵과 삼단 아이스크림을 입고 쓰는 차림이에요", sets: DESSERT },
];
/** 낱개 아이템에 세트를 더한 상자. 나머지 아이템은 boxes.ts에 있다. */
export const MIXED_BOXES = {
  outfit: { id: "outfit", name: "의상 상자", summary: "골목 연주자와 비 오는 날, 빵집의 아침 세트에 상자에서만 나오는 옷과 모자를 더했어요", sets: STREET },
  gala: { id: "gala", name: "예복 상자", summary: "백조 무도회와 공작 대례 세트, 드레스와 갑옷과 왕관이 들어 있어요", sets: [...BALL, DIVINE.thorn] },
  police: { id: "police", name: "출동 상자", summary: "기마 순찰대와 항공 구조대, 비밀 수사관 세트에 특공대 장비와 순찰견을 더했어요", sets: PATROL },
  mascot: { id: "mascot", name: "인형탈 상자", summary: "루돌프와 마법소녀, 곰과 말과 비둘기까지 머리에 통째로 쓰는 탈이에요. 탈 위에 모자도 쓸 수 있어요", sets: MASCOT_SETS },
  hangout: { id: "hangout", name: "번화가 상자", summary: "하키 저지와 후드티, 눈꽃 카디건, 새하얀 집업처럼 거리에서 입는 차림이에요", sets: [...HANGOUT_SETS, ...STROLL_SETS] },
} as const satisfies Record<string, SetBox>;
/** 세트가 들어 있는 모든 상자 */
export const BOXES_WITH_SETS: readonly SetBox[] = [...Object.values(MIXED_BOXES), ...SET_BOXES];
export const THEME_SETS: readonly ThemeSet[] = BOXES_WITH_SETS.flatMap((b) => b.sets);
/** 상자에는 있지만 세트에 속하지 않는 아이템 */
export { HANGOUTS, MASCOTS, RELICS };
/** 상자에 없고 이벤트에서만 받는 아이템 */
export { KEEPSAKES };
export const setPieces = (set: ThemeSet) => [...set.pieces.map(([part]) => part.id), ...(set.effect ? [set.effect[0]] : [])];
/** 한 벌을 다 갖춰 입은 모습. 한 칸에 두 개면 앞의 것을 입는다. */
export const setLook = (set: ThemeSet) => [...set.pieces.filter(([part], i) => set.pieces.findIndex(([p]) => p.slot === part.slot) === i).map(([part]) => part.id), ...(set.effect ? [set.effect[0]] : [])];
