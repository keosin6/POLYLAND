import type { AvatarSlot } from "./slots";
import { base, boots, calmFace, chestnutShort, forestCoat, inkBob, patrolCap, patrolCoat, townCoat, wheatBob } from "./parts";
import type { AvatarPart } from "./sprite";

export interface StarterItem { id: string; slot: AvatarSlot; name: string; part: AvatarPart }
const item = (part: AvatarPart, name: string): StarterItem => ({ id: part.id, slot: part.slot as AvatarSlot, name, part });

/** 첫 입장 때 고르는 것. 고른 하나만 받는다. */
export const STARTER_HAIR = [item(chestnutShort, "밤색 짧은 머리"), item(inkBob, "먹색 단발"), item(wheatBob, "밀색 단발")] as const;
export const STARTER_OUTFITS = [item(patrolCoat, "순찰복"), item(townCoat, "마을 외투"), item(forestCoat, "숲지기 외투")] as const;
export const STARTER_HAT = item(patrolCap, "순찰모");
/** 모두가 받는 것. */
export const STARTER_BASICS = [item(calmFace, "차분한 얼굴"), item(boots, "가죽 장화"), STARTER_HAT] as const;

export const STARTER_ITEMS: readonly StarterItem[] = [...STARTER_HAIR, ...STARTER_OUTFITS, ...STARTER_BASICS];

const PARTS = new Map(STARTER_ITEMS.map((i) => [i.id, i.part]));

/** 장착한 아이템 ID를 그릴 수 있는 파츠로 바꾼다. 그림이 없는 ID는 건너뛴다. */
export function lookFromItems(itemIds: readonly string[]): AvatarPart[] {
  return [base, ...itemIds.flatMap((id) => PARTS.get(id) ?? [])];
}
