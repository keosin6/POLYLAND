import { findItem, type Rarity } from "./catalog";

/**
 * 귀한 코디의 덤. 입고 있으면 게임 보상을 조금 더 받는다.
 * 도박, 대결, 출석, 미션, 업적에는 붙지 않는다. 덤은 게임의 하루 보상에 비례하므로 저절로 상한이 있다.
 */
const PERKS: Readonly<Partial<Record<Rarity, number>>> = { epic: 2, limited: 2, mythic: 6 };
/** 모두 더해도 이보다 많이 붙지 않는다(%). */
export const MOST_PERK = 30;

/** 아이템 하나의 덤(%). 칭호는 옷이 아니라 세지 않는다. */
export const perkOf = (id: string): number => { const item = findItem(id); return item && item.slot !== "title" ? (PERKS[item.rarity] ?? 0) : 0; };
/** 입은 모습 전체의 덤(%) */
export const lookPerk = (look: readonly string[]): number => Math.min(MOST_PERK, [...new Set(look)].reduce((sum, id) => sum + perkOf(id), 0));
/** 덤으로 받는 포인트. 1포인트보다 작은 값은 올려 준다. */
export const bonusFor = (reward: number, look: readonly string[]): number => Math.ceil((reward * lookPerk(look)) / 100);
