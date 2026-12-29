import type { Corner, Room } from "./rooms";

/** 의상실: 내 옷장이 늘어선 나만의 방. 저마다 가진 것이 달라 다른 사람과 함께 걷지 않는다. */
export const WARDROBE_HALF = 18.6;
/** 뒷벽에 난 큰 거울. 벽 너머에 똑같이 생긴 방을 지어, 비친 모습도 벽 뒤에 선다. */
export const MIRROR = { x: 0, z: -7.3, w: 5, h: 5.3, depth: 6.4 } as const;
export const MIRROR_ID = "mirror";
export const BEFORE_MIRROR = [0, -4.7] as const;
export const TAILOR = [-2.95, -5.9] as const;

const wall = (slot: Corner["slot"], x: number): Corner => ({ slot, kind: "wall", x, z: -6.6 });
const table = (slot: Corner["slot"], x: number): Corner => ({ slot, kind: "table", x, z: 1 });
/** 벽에는 옷장이, 앞줄에는 낮은 장이 있다. 자주 바꾸는 것일수록 거울에서 가깝다. */
export const CLOSETS: readonly Corner[] = [
  wall("outfit", -5.7), wall("hair", 5.7), wall("back", -10.6), wall("face", 10.6), wall("effect", -15.5), wall("background", 15.5),
  table("hat", -6.8), table("accessory", 6.8), table("shoes", -11.4), table("glasses", 11.4), table("pet", -16), table("hand", 16),
];
export const CLOSET = { w: 3.7, h: 3.2, d: 0.9 } as const;
export const CHEST = { w: 3.3, h: 0.78, d: 1.25 } as const;
export const beforeCloset = ({ kind, x, z }: Corner) => [x, kind === "wall" ? -4.5 : z + CHEST.d / 2 + 0.85] as const;

export const WARDROBE: Room = {
  id: "wardrobe", title: "의상실",
  floor: { x0: -WARDROBE_HALF + 1, x1: WARDROBE_HALF - 1, z0: -6.4, z1: 5.7 }, start: { x: 0, z: 1.6 }, exit: [0, 5.3], outside: { x: -4.9, z: -5.3 },
  obstacles: [
    ...CLOSETS.map(({ kind, x, z }) => (kind === "wall" ? { x, z, w: CLOSET.w + 0.4, d: CLOSET.d + 0.9 } : { x, z, w: CHEST.w + 0.5, d: CHEST.d + 0.4 })),
    { x: TAILOR[0], z: TAILOR[1], w: 1.1, d: 1.2 }, { x: 2.95, z: -6.2, w: 1, d: 1.1 },
    { x: -4.1, z: 4.9, w: 1.1, d: 0.9 }, { x: 4.1, z: 4.9, w: 1.1, d: 0.9 },
  ],
};
