import { FORTUNES, RESIDENTS, type GiftId, type Resident } from "./catalog";

export const ERRANDS_A_DAY = 3;
export const ERRAND_REWARD = 20;
export const GIFT_PRICE = 20;
/** 친밀도가 오르는 양. 인사와 선물은 주민마다 하루에 한 번씩이다. */
export const HEARTS = { greet: 1, errand: 2, gift: 2, favorite: 4 } as const;
export const LEVELS = [{ from: 0, title: "낯선 사이" }, { from: 4, title: "아는 사이" }, { from: 12, title: "친한 사이" }, { from: 25, title: "단짝" }] as const;
export const FRIEND_HEARTS = LEVELS[2].from;
export const levelOf = (hearts: number) => LEVELS.findLastIndex((l) => hearts >= l.from);

export const heartsForGift = (resident: Resident, gift: GiftId) => (resident.likes === gift ? HEARTS.favorite : HEARTS.gift);

export interface Errand { slot: number; giver: string; receiver: string; parcel: string; status: "open" | "carrying" | "done" }

/** 같은 글자에서 늘 같은 수가 나온다. */
function* numbers(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  for (;;) {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    yield (t ^ (t >>> 14)) >>> 0;
  }
}

/** 오늘의 심부름. 사람과 날짜로 정해지고, 맡긴 주민과 받을 주민은 서로 멀리 있으며 겹치지 않는다. */
export function errandsOf(userId: string, day: string): Errand[] {
  const random = numbers(`${userId}:${day}`), left = [...RESIDENTS];
  const pick = (ok: (r: Resident) => boolean) => {
    const from = left.filter(ok), chosen = from[random.next().value! % from.length]!;
    left.splice(left.indexOf(chosen), 1);
    return chosen;
  };
  return Array.from({ length: ERRANDS_A_DAY }, (_, slot) => {
    const giver = pick(() => true), [gx, gz] = giver.path[0]!;
    const receiver = pick((r) => Math.hypot(r.path[0]![0] - gx, r.path[0]![1] - gz) > 20);
    return { slot, giver: giver.id, receiver: receiver.id, parcel: giver.parcel, status: "open" };
  });
}

export const fortuneOf = (userId: string, day: string) => FORTUNES[numbers(`fortune:${userId}:${day}`).next().value! % FORTUNES.length]!;

export const HANDS = ["가위", "바위", "보"] as const;
/** 1이면 앞사람이 이기고, -1이면 지고, 0이면 비긴다. */
export const beats = (a: number, b: number): -1 | 0 | 1 => (a === b ? 0 : (a - b + 3) % 3 === 1 ? 1 : -1);
