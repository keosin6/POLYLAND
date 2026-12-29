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
export interface Theme { id: string; name: string; sets: readonly ThemeSet[] }
/** 도감에서 세트를 묶어 보여 주는 갈래. 어느 상자에서 나오는지와는 관계없다. 상자는 boxes.ts가 부위로 나눈다. */
export const THEMES: readonly Theme[] = [
  { id: "street", name: "골목길", sets: STREET },
  { id: "gala", name: "무도회", sets: [...BALL, DIVINE.thorn] },
  { id: "police", name: "출동", sets: PATROL },
  { id: "mascot", name: "인형탈", sets: MASCOT_SETS },
  { id: "hangout", name: "번화가", sets: [...HANGOUT_SETS, ...STROLL_SETS] },
  { id: "season", name: "사계절", sets: [...SEASON, DIVINE.spring] },
  { id: "critter", name: "동물 잠옷", sets: CRITTER },
  { id: "myth", name: "신들", sets: [...MYTH, DIVINE.solar] },
  { id: "folklore", name: "설화", sets: [...FOLKLORE, DIVINE.abyss] },
  { id: "night", name: "달밤", sets: [...NIGHT, DIVINE.lunar] },
  { id: "machine", name: "태엽 도시", sets: [...MACHINE, DIVINE.astral] },
  { id: "fable", name: "동화", sets: FABLE },
  { id: "nature", name: "숲속", sets: NATURE },
  { id: "adventure", name: "모험가", sets: ADVENTURE },
  { id: "wuxia", name: "강호", sets: WUXIA },
  { id: "dessert", name: "디저트", sets: DESSERT },
];
export const THEME_SETS: readonly ThemeSet[] = THEMES.flatMap((t) => t.sets);
/** 상자에는 있지만 세트에 속하지 않는 아이템 */
export { HANGOUTS, MASCOTS, RELICS };
/** 상자에 없고 이벤트에서만 받는 아이템 */
export { KEEPSAKES };
export const setPieces = (set: ThemeSet) => [...set.pieces.map(([part]) => part.id), ...(set.effect ? [set.effect[0]] : [])];
/** 한 벌을 다 갖춰 입은 모습. 한 칸에 두 개면 앞의 것을 입는다. */
export const setLook = (set: ThemeSet) => [...set.pieces.filter(([part], i) => set.pieces.findIndex(([p]) => p.slot === part.slot) === i).map(([part]) => part.id), ...(set.effect ? [set.effect[0]] : [])];
