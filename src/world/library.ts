import { DRAWN_SLOTS } from "@/modules/avatar/catalog";
import type { Corner, Room } from "./rooms";

/** 도감 서고: 가운데 홀에서 종류마다 하나씩 있는 전시실로 들어간다. 저마다 모은 것이 달라 다른 사람과 함께 걷지 않는다. */
export type WingSlot = Corner["slot"];
export const isWing = (slot: string): slot is WingSlot => DRAWN_SLOTS.some(([id]) => id === slot);
const OUTSIDE = { x: 4.9, z: -5.3 } as const;

// ---- 가운데 홀 ----
export const LOBBY_HALF = 26.4;
export const DOOR = { w: 2.3, h: 3.7 } as const;
export const DOORS: readonly { slot: WingSlot; x: number }[] = DRAWN_SLOTS.map(([slot], i) => ({ slot, x: (i % 2 ? 1 : -1) * (5 + Math.floor(i / 2) * 3.8) }));
export const beforeDoor = (slot: WingSlot) => [DOORS.find((d) => d.slot === slot)!.x, -5.6] as const;
/** 모은 만큼을 적은 큰 책 */
export const LECTERN = { x: 0, z: -4.6, w: 3.4, d: 1.6 } as const;
export const BEFORE_LECTERN = [0, -2.9] as const;
export const LIBRARIAN = [1.15, -4.7] as const;
/** 모으고 있는 세트를 입은 마네킹의 받침 */
export const PEDESTALS = [-7.4, 7.4, -12, 12, -16.6, 16.6].map((x) => ({ x, z: 0.6 }));
export const PEDESTAL_Y = 0.36;

export const LOBBY: Room = {
  id: "collection", title: "도감 서고",
  floor: { x0: -LOBBY_HALF + 1, x1: LOBBY_HALF - 1, z0: -6.4, z1: 5.7 }, start: { x: 0, z: 2.4 }, exit: [0, 5.3], outside: OUTSIDE,
  obstacles: [
    { x: LECTERN.x, z: -5.4, w: LECTERN.w + 0.6, d: 3.4 },
    ...PEDESTALS.map(({ x, z }) => ({ x, z, w: 1.9, d: 1.7 })),
    { x: -4.1, z: 4.9, w: 1.1, d: 0.9 }, { x: 4.1, z: 4.9, w: 1.1, d: 0.9 },
  ],
};

// ---- 전시실 ----
/** 한 칸의 크기(도트), 줄 수, 한 칸(1)에 들어가는 도트 수. 값이 클수록 작은 모형이 된다. */
const SHELVES: Readonly<Record<WingSlot, readonly [w: number, h: number, rows: number, ppu: number]>> = {
  outfit: [30, 36, 4, 32], hair: [32, 38, 3, 27], face: [30, 30, 3, 21], shoes: [24, 18, 5, 22], hat: [36, 36, 4, 33], glasses: [30, 37, 3, 27],
  accessory: [36, 30, 3, 22], back: [68, 64, 3, 45], hand: [36, 60, 3, 43], pet: [28, 28, 4, 26], effect: [68, 66, 2, 32], background: [68, 60, 2, 29],
};
export interface Bay { x: number; from: number; to: number }
export interface Wing { slot: WingSlot; cell: { w: number; h: number }; cols: number; rows: number; ppu: number; bay: { w: number; h: number }; bays: readonly Bay[]; half: number }

/** 물건 수에 맞춰 진열장을 늘린다. 앞 번호의 진열장일수록 들어온 자리에서 가깝다. */
export function wingOf(slot: WingSlot, count: number): Wing {
  const [w, h, rows, ppu] = SHELVES[slot], cols = Math.max(2, Math.round((4.8 * ppu) / w)), per = cols * rows, n = Math.max(1, Math.ceil(count / per));
  const bay = { w: (cols * w) / ppu + 0.3, h: (rows * h) / ppu + 0.3 }, step = bay.w + 0.7;
  const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step).sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
  return { slot, cell: { w, h }, cols, rows, ppu, bay, bays: xs.map((x, i) => ({ x, from: i * per, to: Math.min(count, (i + 1) * per) })), half: Math.max(8, (n * step) / 2 + 1.4) };
}
export const beforeBay = ({ x }: Bay) => [x, -5] as const;
/** 문은 1번 진열장과 마주 본다. 좁은 화면에서도 들어서자마자 가장 귀한 것이 보인다. */
export const doorOf = (wing: Wing) => wing.bays[0]!.x;
export const BENCH_Z = 0.9;
/** 전시를 바라보며 쉬는 긴 의자. 들어온 길은 비워 둔다. */
export const benchesOf = (wing: Wing) => Array.from({ length: Math.ceil(wing.half / 4) }, (_, i) => 4.8 + i * 8).flatMap((x) => [doorOf(wing) - x, doorOf(wing) + x]).filter((x) => Math.abs(x) < wing.half - 2);

export const wingRoom = (wing: Wing, title: string): Room => ({
  id: `collection-${wing.slot}`, title: `${title} 전시실`,
  floor: { x0: -wing.half + 0.8, x1: wing.half - 0.8, z0: -6, z1: 5.7 }, start: { x: doorOf(wing), z: 2.4 }, exit: [doorOf(wing), 5.3], outside: OUTSIDE,
  obstacles: [...benchesOf(wing).map((x) => ({ x, z: BENCH_Z, w: 3, d: 1.1 })), ...[-3.4, 3.4].map((x) => ({ x: doorOf(wing) + x, z: 4.9, w: 1.1, d: 0.9 }))],
});

/** 모은 것을 먼저, 그 안에서는 귀한 것을 먼저 건다. */
const RANK = ["limited", "legend", "epic", "rare", "uncommon", "common"];
export const byPride = <T extends { owned: boolean; rarity: string }>(list: readonly T[]) => [...list].sort((a, b) => Number(b.owned) - Number(a.owned) || RANK.indexOf(a.rarity) - RANK.indexOf(b.rarity));
