import { GAME_CATALOG } from "@/games/catalog";
import { BOXES } from "@/modules/avatar/boxes";
import { GROUND } from "./map";
import type { Obstacle, Vec2 } from "./movement";

/** 건물 안의 방. 자리는 모두 여기서 정하고, 그림은 stages/가 같은 자리에 그린다. */
export interface Room {
  id: string;
  title: string;
  /** 걸을 수 있는 바닥 */
  floor: { x0: number; x1: number; z0: number; z1: number };
  start: Vec2;
  exit: readonly [x: number, z: number];
  /** 나가면 서는 광장의 자리 */
  outside: Vec2;
  obstacles: readonly Obstacle[];
}

// ---- 명예의 전당 ----
export const PODIUM = { x: 0, z: -4.9, w: 7.6, d: 2.8 } as const;
/** 단상의 1위, 2위, 3위가 서는 곳과 높이 */
export const STEPS = [[0, -5, 1.5], [-2.45, -4.8, 1], [2.45, -4.8, 0.7]] as const;
/** 받침대. 벽 앞줄과 바깥 줄을 어긋나게 놓아 앞사람이 뒷사람을 가리지 않는다. */
const COLUMNS = [6.6, 9.8, 13, 16.2, 19.4] as const;
const SLOTS: readonly (readonly [x: number, z: number])[] = [
  [-8.2, 1], [8.2, 1],
  ...COLUMNS.flatMap((x) => [[-x, -5.3], [x, -5.3]] as const),
  ...[11.4, 14.6, 17.8].flatMap((x) => [[-x, 1], [x, 1]] as const),
];
/** 받침대마다 걸리는 순위. 게임은 목록에 있는 순서대로 가까운 자리부터 채운다. */
export const STANDS: readonly { id: string; x: number; z: number }[] = ["achievements", "week", ...GAME_CATALOG.filter((g) => g.status === "live").map((g) => g.id)]
  .slice(0, SLOTS.length).map((id, i) => ({ id, x: SLOTS[i]![0], z: SLOTS[i]![1] }));
export const STAND_SIZE = { w: 1.5, h: 0.62, d: 1.2 } as const;

const HALL: Room = {
  id: "hall", title: "명예의 전당",
  floor: { x0: -21, x1: 21, z0: -6.6, z1: 5.7 }, start: { x: 0, z: 2.4 }, exit: [0, 5.3], outside: { x: 0, z: -5.6 },
  obstacles: [
    { ...PODIUM, w: PODIUM.w + 0.6, d: PODIUM.d + 0.4 },
    ...STANDS.map(({ x, z }) => ({ x, z, w: STAND_SIZE.w + 0.5, d: STAND_SIZE.d + 0.3 })),
    { x: -4.1, z: 4.9, w: 1.1, d: 0.9 }, { x: 4.1, z: 4.9, w: 1.1, d: 0.9 },
  ],
};

// ---- 뽑기방 ----
/** 가운데 무대에 놓는 가장 큰 기계 */
export const GRAND = { id: "legend", x: 0, z: -4.9 } as const;
/** 무대 양옆에서 오늘의 세트를 입고 있는 마네킹 */
export const MODELS = [[-3, -4.6], [3, -4.6]] as const;
export const MODEL_Y = 0.42;
export const MACHINE_SIZE = { w: 1.5, d: 1.1 } as const;
/** 기계의 자리. 상자가 늘면 양옆으로 방이 길어진다. 벽 쪽 줄과 바깥 줄은 어긋나게 놓는다. */
const others = BOXES.filter((b) => b.id !== GRAND.id), COLS = Math.ceil(others.length / 4);
const MACHINE_SLOTS = Array.from({ length: COLS }, (_, i) => [[-6 - i * 3.2, -5.4], [6 + i * 3.2, -5.4], [-7.6 - i * 3.2, 1], [7.6 + i * 3.2, 1]] as const).flat();
export const MACHINES: readonly { id: string; x: number; z: number }[] = [GRAND, ...others.map(({ id }, i) => ({ id, x: MACHINE_SLOTS[i]![0], z: MACHINE_SLOTS[i]![1] }))];
export const GACHA_HALF = 7.6 + (COLS - 1) * 3.2 + 2.2;

const GACHA: Room = {
  id: "gacha", title: "뽑기방",
  floor: { x0: -GACHA_HALF + 1, x1: GACHA_HALF - 1, z0: -6.6, z1: 5.7 }, start: { x: 0, z: 2.4 }, exit: [0, 5.3], outside: { x: 14.6, z: -0.7 },
  obstacles: [
    { x: GRAND.x, z: GRAND.z, w: 4.4, d: 3 },
    ...MODELS.map(([x, z]) => ({ x, z, w: 1.6, d: 1.5 })),
    ...MACHINES.filter((m) => m !== GRAND).map(({ x, z }) => ({ x, z, w: MACHINE_SIZE.w + 0.5, d: MACHINE_SIZE.d + 0.4 })),
    { x: -4.1, z: 4.9, w: 1.1, d: 0.9 }, { x: 4.1, z: 4.9, w: 1.1, d: 0.9 },
  ],
};
/** 기계를 살피려고 서는 자리 */
export const frontOf = ({ id, x, z }: { id: string; x: number; z: number }) => [x, z + (id === GRAND.id ? 2.1 : MACHINE_SIZE.d / 2 + 0.85)] as const;

export const ROOMS = { hall: HALL, gacha: GACHA } as const satisfies Record<string, Room>;
export type RoomId = keyof typeof ROOMS;
/** 함께 있는 사람을 나누는 단위: 광장과 방들 */
export const SPACE_IDS = ["plaza", "hall", "gacha"] as const satisfies readonly ("plaza" | RoomId)[];
export type SpaceId = (typeof SPACE_IDS)[number];
export const groundOf = (space: SpaceId) => (space === "plaza" ? GROUND : ROOMS[space].floor);

export const blockedIn = ({ floor, obstacles }: Room, x: number, z: number) =>
  x < floor.x0 || x > floor.x1 || z < floor.z0 || z > floor.z1 || obstacles.some((o) => Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2);
