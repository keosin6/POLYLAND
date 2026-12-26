import type { Roll } from "./cards";

/** 경찰 출동의 규칙. 화살표를 차례대로 눌러 도망친다. */
export const RAID_KEYS = ["up", "down", "left", "right"] as const;
export type RaidKey = (typeof RAID_KEYS)[number];
export const RAID_LENGTH = 8;
export const RAID_MS = 5000;
/** 서버까지 오가는 시간을 봐준다. */
export const RAID_GRACE_MS = 3000;
/** 이만큼까지는 잘못 눌러도 된다. */
export const RAID_SLIPS = 1;
/** 포인트를 건 판이 끝날 때 출동할 확률(%) */
export const RAID_CHANCE = 4;
/** 한 번 출동하면 이동안은 오지 않는다. */
export const RAID_REST_MS = 10 * 60_000;

/** 벌금은 가진 포인트의 5분의 1. 아무리 많아도 500, 적어도 100이고 가진 것보다 많이 내지는 않는다. */
export const FINE = { least: 100, most: 500, share: 5 } as const;
export const fineFor = (balance: number) => Math.min(balance, Math.max(FINE.least, Math.min(FINE.most, Math.floor(balance / FINE.share))));

/** 같은 화살표가 세 번 이어지지 않게 고른다. */
export function raidKeys(roll: Roll): RaidKey[] {
  const keys: RaidKey[] = [];
  while (keys.length < RAID_LENGTH) { const key = RAID_KEYS[roll(4)]!; if (key !== keys.at(-1) || key !== keys.at(-2)) keys.push(key); }
  return keys;
}
/** 누른 차례를 처음부터 따라가 본다. 틀린 것은 그 자리에서 다시 눌러야 한다. */
export function readPresses(keys: readonly RaidKey[], pressed: readonly RaidKey[]) {
  let at = 0, slips = 0;
  for (const key of pressed) {
    if (at >= keys.length || slips > RAID_SLIPS) break;
    if (key === keys[at]) at++; else slips++;
  }
  const failed = slips > RAID_SLIPS;
  return { at, slips, failed, escaped: !failed && at === keys.length };
}
