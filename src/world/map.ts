import { findGame } from "@/games/catalog";
import { DESTINATIONS } from "@/ui/navigation";
import { isIconName, type IconName } from "@/ui/PixelIcon";
import type { Obstacle } from "./movement";

/**
 * 세계의 지도. 지역, 길, 건물, 간판의 자리를 모두 여기서 정한다.
 * x는 오른쪽, z는 화면 앞쪽이다. 카메라가 남쪽에서 보므로 높은 것은 지역의 북쪽(z가 작은 쪽)에 둔다.
 */
export type Ground = "stone" | "dirt" | "gravel" | "sand";
export interface Zone { id: string; title: string; x: number; z: number; rx: number; rz: number; ground: Ground; /** 지도에서 골랐을 때 서는 곳 */ arrive: readonly [number, number] }

export const ZONES = [
  { id: "plaza", title: "광장", x: 0, z: -1, rx: 11.5, rz: 7.2, ground: "stone", arrive: [0, 3.1] },
  { id: "library", title: "서재 거리", x: -32, z: -1, rx: 11.5, rz: 7, ground: "stone", arrive: [-32, 0.5] },
  { id: "lake", title: "호숫가", x: 32, z: -0.4, rx: 11.5, rz: 5.8, ground: "sand", arrive: [32, 1] },
  { id: "mine", title: "옛 광산", x: -45, z: 28, rx: 11.5, rz: 7, ground: "gravel", arrive: [-45, 28.6] },
  { id: "farm", title: "텃밭 들판", x: -15, z: 28, rx: 11.5, rz: 7, ground: "dirt", arrive: [-15, 28.6] },
  { id: "garden", title: "놀이 정원", x: 15, z: 28, rx: 11.5, rz: 7, ground: "stone", arrive: [15, 28.6] },
  { id: "training", title: "순찰 훈련장", x: 45, z: 28, rx: 11.5, rz: 7, ground: "sand", arrive: [45, 28.6] },
  { id: "commons", title: "놀이마당", x: 0, z: 47, rx: 13, rz: 7, ground: "dirt", arrive: [0, 47.5] },
  { id: "casino", title: "도박장", x: 36, z: 47, rx: 12, rz: 7, ground: "stone", arrive: [36, 47.5] },
] as const satisfies readonly Zone[];
export type ZoneId = (typeof ZONES)[number]["id"];

interface Road { from: readonly [number, number]; to: readonly [number, number]; half: number; ground: Ground }
export const ROADS: readonly Road[] = [
  { from: [-32, 0.2], to: [32, 0.2], half: 2, ground: "stone" },
  { from: [0, 0], to: [0, 47], half: 2, ground: "stone" },
  { from: [-32, 0], to: [-30, 28.5], half: 1.8, ground: "dirt" },
  { from: [32, 0], to: [30, 28.5], half: 1.8, ground: "dirt" },
  { from: [-45, 28.5], to: [45, 28.5], half: 2, ground: "dirt" },
  { from: [0, 47.5], to: [36, 47.5], half: 1.8, ground: "dirt" },
];
/** 호수로 뻗은 나무다리 */
export const PIER = { x: 30, from: -4, to: -9, half: 0.8 } as const;
export const LAKE = { x: 33, z: -12, rx: 13, rz: 6.2 } as const;
/** 바닥 그림의 범위. 가장자리는 숲이 가린다. */
export const GROUND = { x0: -64, x1: 64, z0: -18, z1: 60 } as const;

const toLine = (x: number, z: number, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number]) => {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
  return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
};
const inZone = (x: number, z: number, o: Zone, scale = 1) => (1 - Math.hypot((x - o.x) / (o.rx * scale), (z - o.z) / (o.rz * scale))) * o.rz * scale;

/** 걸을 수 있는 땅의 안쪽으로 얼마나 들어와 있는지. 0보다 작으면 갈 수 없다. */
export function reach(x: number, z: number): number {
  let best = PIER.half - toLine(x, z, [PIER.x, PIER.from], [PIER.x, PIER.to]);
  for (const zone of ZONES) best = Math.max(best, inZone(x, z, zone));
  for (const r of ROADS) best = Math.max(best, r.half - toLine(x, z, r.from, r.to));
  return best;
}

/** 포장한 땅의 종류와 가장자리까지의 거리. 풀밭이면 null. */
export function paving(x: number, z: number): { ground: Ground; depth: number } | null {
  let ground: Ground = "stone", depth = 0;
  for (const zone of ZONES) { const d = inZone(x, z, zone, 0.78); if (d > depth) { depth = d; ground = zone.ground; } }
  // 길은 지역 안쪽까지 이어지지만 지역의 바닥이 먼저다.
  if (!depth) for (const r of ROADS) { const d = r.half - 0.3 - toLine(x, z, r.from, r.to); if (d > depth) { depth = d; ground = r.ground; } }
  if (!depth) { const d = 1 - toLine(x, z, [-5, -5.9], [5, -5.9]); if (d > 0) depth = d; }
  return depth ? { ground, depth } : null;
}

export const inLake = (x: number, z: number, margin = 0) => Math.hypot((x - LAKE.x) / (LAKE.rx + margin), (z - LAKE.z) / (LAKE.rz + margin)) < 1;
export const zoneAt = (x: number, z: number): (typeof ZONES)[number] | undefined => ZONES.find((o) => inZone(x, z, o) > 0);

// ---- 건물과 물건 ----
export interface Plot { id: string; x: number; z: number; w: number; h: number; d: number }
export const PLOTS = [
  { id: "arcade", x: -8.4, z: -3.2, w: 5, h: 3.2, d: 3.4 },
  { id: "avatar", x: -4.9, z: -8, w: 3.9, h: 3.1, d: 3 },
  { id: "hall", x: 0, z: -9, w: 5, h: 4, d: 3.6 },
  { id: "collection", x: 4.9, z: -8, w: 3.9, h: 3.1, d: 3 },
  { id: "shop", x: 8.4, z: -3.2, w: 5, h: 3.2, d: 3.4 },
  { id: "boxes", x: 14.6, z: -4.5, w: 4, h: 3, d: 3 },
  { id: "sudoku", x: -32, z: -7.6, w: 5.4, h: 3.8, d: 3.4 },
  { id: "typing", x: -38.4, z: -6.2, w: 4, h: 3, d: 3 },
  { id: "number-guess", x: -25.6, z: -6.2, w: 4, h: 3, d: 3 },
  { id: "casino", x: 36, z: 38.4, w: 6.4, h: 3.6, d: 3.6 },
  { id: "reaction", x: 45, z: 19.4, w: 5.4, h: 3.2, d: 3.4 },
] as const satisfies readonly Plot[];

/** 가로등. 가까운 네 개만 실제로 빛을 비춘다. */
export const LAMPS: readonly (readonly [number, number])[] = [
  [-3.7, 2.6], [3.7, 2.6], [-3.4, -4.4], [3.4, -4.4], [-14, -2.2], [-20, 2.6], [20, -2.2],
  [-35.4, -3.6], [-28.6, -3.6], [-38, 3.4], [-26.4, 3.4], [26.6, -3.4], [35, -4], [27, 3.6], [38, 3],
  [-2.5, 10], [2.5, 17], [-33.6, 10], [-28.2, 18], [33.6, 10], [28.2, 18],
  [-48.6, 23], [-41.4, 23], [-51, 31.6], [-39, 31.6], [-18.6, 23], [-11.4, 23], [-21, 31.6], [-9, 31.6],
  [11.4, 23.4], [18.6, 23.4], [9, 31.6], [21, 31.6], [41.4, 23], [48.6, 23], [39, 31.6], [51, 31.6],
  [-2.6, 35.5], [2.6, 38], [-4.6, 44.4], [4.6, 44.4], [-8.5, 50.4], [8.5, 50.4],
  [16.5, 45.2], [22.5, 49.8], [32.4, 42], [39.6, 42], [27, 49.8], [45, 49.8],
];

/** 지역마다 있는 물건이 차지하는 자리. 그림은 landmarks.ts가 같은 자리에 그린다. */
export const PROPS = {
  fountain: { x: 0, z: -1.4, w: 3.9, d: 3.5 },
  benchWest: { x: -6, z: 1, w: 1.9, d: 0.8 }, benchEast: { x: 6, z: 1, w: 1.9, d: 0.8 },
  cards: { x: -36.5, z: 2.4, w: 2.4, d: 1.3 },
  bubbles: { x: 37, z: -3.9, w: 1.8, d: 1.2 },
  cave: { x: -45, z: 19.6, w: 10, d: 4.6 },
  cart: { x: -51, z: 25.2, w: 2.8, d: 1.4 },
  bricks: { x: -39, z: 25, w: 3.2, d: 1.2 },
  molePlot: { x: -20, z: 25, w: 4.4, d: 2.4 },
  snakeGrass: { x: -10, z: 25, w: 4.4, d: 2.2 },
  windmill: { x: -15, z: 20, w: 3.4, d: 3 },
  gomoku: { x: 9, z: 25.6, w: 2, d: 1.5 },
  ticTacToe: { x: 15, z: 23, w: 2.6, d: 0.8 },
  solitaire: { x: 21, z: 25.6, w: 2, d: 1.5 },
  hurdles: { x: 51, z: 25, w: 4, d: 1.4 },
  duelTable: { x: 15, z: 31.7, w: 4.4, d: 1.8 },
  pavilion: { x: 0, z: 43, w: 6, d: 2.6 }, matWest: { x: -7.6, z: 46.4, w: 3.4, d: 2 }, matEast: { x: 7.6, z: 46.4, w: 3.4, d: 2 },
  lanternStand: { x: 29.4, z: 44, w: 2.6, d: 1.4 }, blackjack: { x: 42.6, z: 44, w: 2.4, d: 1.3 }, seotda: { x: 31.4, z: 50.2, w: 3, d: 1.8 }, poker: { x: 40.6, z: 50.2, w: 2.8, d: 1.8 },
  slots: { x: 36, z: 50.8, w: 2.8, d: 0.9 }, wheel: { x: 26.8, z: 47.2, w: 1.8, d: 0.8 }, track: { x: 45.2, z: 47.6, w: 2.2, d: 0.9 },
  dummies: { x: 39, z: 25, w: 3.4, d: 0.9 },
} as const satisfies Record<string, Obstacle>;

export const HEDGES = [[-5.6, 3.6, 2], [5.6, 3.6, 2], [-8, 2.9, 1.5], [8, 2.9, 1.5]] as const;

export const OBSTACLES: readonly Obstacle[] = [
  ...PLOTS.map(({ x, z, w, d }) => ({ x, z, w: w + 0.5, d: d + 0.5 })),
  ...LAMPS.map(([x, z]) => ({ x, z, w: 0.6, d: 0.5 })),
  ...HEDGES.map(([x, z, w]) => ({ x, z, w: w + 0.3, d: 0.8 })),
  ...Object.values(PROPS),
];

// ---- 들어갈 수 있는 곳 ----
export interface Spot { href: string; title: string; icon: IconName; door: readonly [x: number, z: number]; signY: number }
const GAMES: Readonly<Record<string, readonly [x: number, z: number, signY: number, zone: ZoneId]>> = {
  sudoku: [-32, -5, 4.2, "library"], typing: [-38.4, -3.8, 3.4, "library"], "number-guess": [-25.6, -3.8, 3.4, "library"], "memory-cards": [-36.5, 1.2, 1.7, "library"],
  fishing: [30, -8.4, 2.9, "lake"], "bubble-shooter": [37, -2.7, 2.9, "lake"],
  minesweeper: [-45, 22.6, 3.6, "mine"], "2048": [-51, 26.6, 2.9, "mine"], "block-stack": [-39, 26.3, 3.2, "mine"],
  "whack-a-mole": [-20, 26.9, 2.2, "farm"], snake: [-10, 26.8, 2.2, "farm"],
  gomoku: [9, 27, 2.2, "garden"], "tic-tac-toe": [15, 24.1, 3, "garden"], solitaire: [21, 27, 2.2, "garden"],
  reaction: [45, 22, 3.5, "training"], "endless-run": [51, 26.4, 2.2, "training"],
};
export const zoneOfGame = (gameId: string) => ZONES.find((o) => o.id === GAMES[gameId]?.[3]);
export const gamesIn = (zone: ZoneId) => Object.entries(GAMES).filter(([, at]) => at[3] === zone).map(([id]) => findGame(id)!.title);

/** 간판이 서는 모든 곳. 문 앞에서 Enter를 누르거나 간판을 누르면 들어간다. */
export const SPOTS: readonly Spot[] = [
  ...DESTINATIONS.map(({ href, inside, title, icon, door, signY }) => ({ href: inside ?? href, title, icon, door, signY })),
  { href: "/gacha/inside", title: "뽑기", icon: "box", door: [14.6, -1.5], signY: 3.4 },
  { href: "/duel", title: "대결장", icon: "duel", door: [15, 33.4], signY: 2.4 },
  { href: "/yut/big", title: "윷놀이 큰마당", icon: "yut", door: [0, 45.2], signY: 3.6 },
  { href: "/yut/plum", title: "매화마당", icon: "yut", door: [-7.6, 48], signY: 1.6 },
  { href: "/yut/chrysanthemum", title: "국화마당", icon: "yut", door: [7.6, 48], signY: 1.6 },
  { href: "/casino", title: "도박장", icon: "casino", door: [36, 41], signY: 4 },
  { href: "/casino/crash", title: "크래시", icon: "crash", door: [29.4, 45.6], signY: 3.4 },
  { href: "/casino/blackjack", title: "블랙잭", icon: "blackjack", door: [42.6, 45.4], signY: 2 },
  { href: "/casino/slots", title: "슬롯머신", icon: "slots", door: [36, 52.1], signY: 2.8 },
  { href: "/casino/roulette", title: "룰렛", icon: "roulette", door: [26.8, 48.5], signY: 3 },
  { href: "/casino/race", title: "동물 경주", icon: "race", door: [45.2, 48.9], signY: 2.3 },
  { href: "/casino#seotda", title: "섯다", icon: "seotda", door: [31.4, 51.8], signY: 1.6 },
  { href: "/casino#poker", title: "포커", icon: "poker", door: [40.6, 51.8], signY: 1.9 },
  ...Object.entries(GAMES).map(([id, [x, z, signY]]): Spot => ({ href: `/arcade/${id}`, title: findGame(id)!.title, icon: isIconName(id) ? id : "arcade", door: [x, z], signY })),
];
