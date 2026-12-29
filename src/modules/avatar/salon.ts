import { bloom, diamond, heart, star } from "./sets/kit";
import { ellipse, mirror, type Point, type Ramp } from "./shading";
import { Z, type Brush, type DrawnPart, type Paint } from "./sprite";

/**
 * 미용실. 앞머리, 옆머리, 뒷머리, 묶은 머리, 장식을 골라 한 가지 머리 모양을 만든다.
 * 좌표는 48x60 밑그림 기준이고, 앞모습의 오른쪽(x가 큰 쪽)이 옆모습에서 보이는 쪽이다.
 */

// ---- 앞머리: 아래쪽 선을 오른쪽 귀 앞에서 왼쪽 귀 앞으로 적는다 ----
const BANGS = {
  /** 눈썹 위로 가지런히 */
  full: [[33.2, 20], [31, 20.8], [29, 19.8], [27, 20.8], [25, 19.8], [23, 20.8], [21, 19.8], [19, 20.8], [17, 19.8], [14.8, 20.6]],
  /** 이마가 비치는 앞머리 */
  sheer: [[33.2, 21], [31.6, 21], [30.8, 17], [29.2, 16.6], [28.4, 20.8], [27.2, 20.8], [26.6, 16.4], [24.8, 16.2], [24, 21], [22.8, 21], [22.2, 16.4], [20.4, 16.6], [19.6, 20.8], [18.4, 20.8], [17.4, 17], [16.4, 21], [14.8, 21]],
  /** 가운데에서 커튼처럼 갈라진 앞머리 */
  curtain: [[33.2, 22.4], [31.6, 22.6], [30.6, 19.8], [28, 17.4], [25.6, 14.4], [24, 12.6], [22.4, 14.4], [20, 17.4], [17.4, 19.8], [16.4, 22.6], [14.8, 22.4]],
  /** 왼쪽 가르마에서 크게 넘긴 앞머리 */
  sweep: [[33.2, 22.6], [31.4, 22.4], [29.4, 20.6], [26, 19.4], [22.4, 17], [19.6, 13.6], [18.2, 16.6], [16.6, 19.6], [14.8, 21]],
  sweepBack: [[33.2, 21], [31.4, 19.6], [29.8, 16.6], [28.4, 13.6], [25.6, 17], [22, 19.4], [18.6, 20.6], [16.6, 22.4], [14.8, 22.6]],
  /** 눈썹 훨씬 위로 자른 앞머리 */
  micro: [[33, 18.6], [31, 17.6], [28.4, 17.2], [24, 17], [19.6, 17.2], [17, 17.6], [15, 18.6]],
  /** 옆으로 갈수록 길어지는 둥근 앞머리 */
  arch: [[33.2, 23.4], [31.6, 22.6], [30, 20.2], [27, 18.8], [24, 18.4], [21, 18.8], [18, 20.2], [16.4, 22.6], [14.8, 23.4]],
  /** 한쪽 눈을 가린 앞머리 */
  veil: [[33.2, 19.6], [31, 18.6], [28.6, 15.4], [26.4, 17], [24.6, 20.6], [22.6, 25], [20.4, 26], [18, 26.4], [15.6, 25], [14.8, 23]],
  /** 가운데로 한 갈래만 내린 앞머리 */
  center: [[33.2, 20.6], [31, 19], [28.4, 16.2], [25.8, 17.4], [24.2, 22.6], [22.4, 17.4], [19.6, 16.2], [17, 19], [14.8, 20.6]],
  /** 쉼표처럼 끝이 안으로 말린 앞머리 */
  comma: [[33.2, 20], [31.6, 21.4], [30.4, 20.4], [30.8, 17.6], [28.4, 15.4], [25, 14.6], [21.6, 16.4], [19.4, 19.2], [17.4, 19.6], [14.8, 21]],
  /** 들쭉날쭉한 앞머리 */
  choppy: [[33.2, 19], [31.8, 21.6], [30.2, 18.2], [28, 21.4], [26.4, 17.6], [24, 20.4], [22.4, 17.4], [20, 21.6], [18.6, 18], [16.6, 21.8], [14.8, 19]],
  /** 이마를 드러내고 얼굴 옆에 잔머리만 */
  wisps: [[33.2, 23.6], [31.8, 24], [31.2, 18.6], [28.6, 15.6], [24, 14.2], [19.4, 15.6], [16.8, 18.6], [16.2, 24], [14.8, 23.6]],
  /** 이마를 모두 드러낸 머리 */
  open: [[33, 18.4], [31, 16.8], [28, 14.8], [24, 14], [20, 14.8], [17, 16.8], [15, 18.4]],
  /** 하트 모양 이마 */
  heart: [[33.2, 20.6], [31, 19.2], [28.6, 16.2], [26, 15.8], [24, 17.8], [22, 15.8], [19.4, 16.2], [17, 19.2], [14.8, 20.6]],
  /** 비스듬히 자른 앞머리 */
  slant: [[33.2, 17], [31, 17], [28, 18.4], [25.6, 18.6], [23, 20], [20.6, 20.4], [18.4, 21.8], [16.6, 22], [14.8, 23]],
  /** 두 갈래만 흘러내린 앞머리 */
  duo: [[33.2, 20.6], [31.4, 19.4], [29.8, 15.6], [27.8, 17], [27, 21.6], [25.4, 15.6], [24, 14.6], [22.6, 15.6], [21, 21.6], [20.2, 17], [18.2, 15.6], [16.6, 19.4], [14.8, 20.6]],
  /** 물결치는 앞머리 */
  ripple: [[33.2, 22], [31.4, 22.4], [29.8, 19.4], [27.8, 21.2], [25.6, 18], [23.2, 21], [21, 18], [18.8, 21.6], [16.8, 19.8], [14.8, 22]],
  /** 눈 바로 위까지 내려온 일자 앞머리 */
  low: [[33.2, 23], [30, 22.4], [27, 21.8], [24, 21.6], [21, 21.8], [18, 22.4], [14.8, 23]],
  /** 네 갈래로 뾰족한 앞머리 */
  fangs: [[33.2, 20], [31, 23], [28.6, 16.6], [26.8, 22], [24, 15.4], [21.2, 22], [19.4, 16.6], [17, 23], [14.8, 20]],
  /** 왼쪽에서 넘어와 보이는 쪽 눈을 가린 앞머리 */
  swoop: [[33.2, 23], [32.4, 25], [30, 26.4], [27.6, 26], [25.4, 25], [23.4, 20.6], [21.6, 17], [19.4, 15.4], [17, 18.6], [14.8, 19.6]],
  /** 한 군데만 틈을 낸 앞머리 */
  split: [[33.2, 21.4], [30, 20.8], [27, 20.4], [24, 20.6], [22, 21], [21, 14], [19.4, 20.6], [17, 21.2], [14.8, 21.6]],
  /** 가운데가 가장 긴 둥근 앞머리 */
  drop: [[33.2, 17.6], [30.6, 18], [28, 19.8], [26, 21.4], [24, 22], [22, 21.4], [20, 19.8], [17.4, 18], [14.8, 17.6]],
  /** 양옆이 눈꼬리를 덮는 앞머리 */
  peek: [[33.2, 26], [31.2, 26.6], [29.8, 23], [28.4, 18.2], [26, 15.4], [24, 14], [22, 15.4], [19.6, 18.2], [18.2, 23], [16.8, 26.6], [14.8, 26]],
  /** 계단처럼 자른 앞머리 */
  steps: [[33.2, 23], [29.6, 23], [29.6, 20.6], [24.8, 20.6], [24.8, 18.2], [19.8, 18.2], [19.8, 16], [14.8, 16.4]],
  /** 깃털처럼 겹겹이 넘긴 앞머리 */
  plume: [[33.2, 22.4], [31.6, 23.6], [30.6, 19.6], [28.8, 22], [27.2, 17.8], [25.2, 20.6], [23.4, 16.4], [21.2, 18.8], [19.4, 13.8], [17.4, 18.4], [14.8, 21.4]],
  /** 이마를 드러내고 가운데로 한 올만 */
  strand: [[33, 18.4], [31, 16.8], [28, 14.8], [26.4, 15.2], [25.8, 21], [23.6, 25.2], [23.4, 15], [20, 14.8], [17, 16.8], [15, 18.4]],
  /** 두 귀 앞으로만 길게 */
  tusks: [[33.4, 27], [32, 27.4], [31, 21], [29.4, 18.4], [26.8, 19.2], [24, 18], [21.2, 19.2], [18.6, 18.4], [17, 21], [16, 27.4], [14.6, 27]],
} as const satisfies Record<string, readonly Point[]>;
export type Bangs = keyof typeof BANGS;
/** 옆모습의 앞머리. 얼굴 앞에서 귀 쪽으로 간다. */
const BLUNT_SIDE: readonly Point[] = [[32.4, 20.2], [30.6, 19.4], [28.8, 20.4], [27, 19.2], [25.6, 21.4]], OPEN_SIDE: readonly Point[] = [[31.8, 17], [29, 15.6], [26.6, 17], [25.4, 19.8]], LONG_SIDE: readonly Point[] = [[32.2, 18], [30, 17], [28.6, 19], [27, 22.8], [25.4, 21.6]];
const SIDE_BANGS: Partial<Record<Bangs, readonly Point[]>> = { micro: OPEN_SIDE, open: OPEN_SIDE, wisps: LONG_SIDE, curtain: LONG_SIDE, sweep: LONG_SIDE, heart: OPEN_SIDE, comma: LONG_SIDE, veil: LONG_SIDE, duo: LONG_SIDE, arch: LONG_SIDE, peek: LONG_SIDE, tusks: LONG_SIDE, plume: LONG_SIDE, strand: OPEN_SIDE, drop: OPEN_SIDE, swoop: [[32.8, 19.6], [31.4, 21.6], [29.8, 19.4], [28, 19.6], [25.6, 22.4]], fangs: [[32.6, 21.6], [31, 18], [29.4, 22.4], [27.8, 18], [25.6, 23]], steps: [[32.4, 21.8], [28.8, 21.8], [28.8, 19.6], [25.6, 19.6]] };
const PARTING: Partial<Record<Bangs, number>> = { sweep: 13, sweepBack: 19, veil: 19, comma: 19, slant: 19, swoop: 13, plume: 13, steps: 13, split: 14 };

// ---- 장식 ----
/** L은 옆모습에서 보이는 쪽 관자놀이, R은 반대쪽 */
export type Spot = "L" | "R" | "two" | "ears" | "top" | "back" | "nape";
export type Deco = (b: Brush) => void;
const SPOTS: Record<Spot, Record<Brush["facing"], readonly Point[]>> = {
  L: { front: [[32, 13.6]], back: [[16, 13.6]], side: [[23.4, 13.6]] }, R: { front: [[16, 13.6]], back: [[32, 13.6]], side: [] },
  two: { front: [[15, 12.6], [33, 12.6]], back: [[15, 12.6], [33, 12.6]], side: [[20.6, 12.6]] }, ears: { front: [[14.4, 21], [33.6, 21]], back: [[14.4, 21], [33.6, 21]], side: [[21.4, 21.4]] },
  top: { front: [[24, 8]], back: [[24, 8]], side: [[21.6, 8]] }, back: { front: [], back: [[24, 14]], side: [[14, 14]] }, nape: { front: [], back: [[24, 25]], side: [[16, 25]] },
};
/** 장식 하나를 (x, y)에 그리는 법 */
export type Charm = (b: Brush, x: number, y: number, z: number) => void;
export const put = (b: Brush, color: string | Ramp, points: readonly Point[], z: number, paint: Paint = {}) => b.shape("head", color, points, { z, ...paint });
export const bow = (c: string, r = 4, knot = "#fff0d8"): Charm => (b, x, y, z) => { for (const k of [-1, 1]) { put(b, c, [[x, y], [x + k * r, y - r * 0.72], [x + k * r * 1.1, y + r * 0.5]], z, { lift: k < 0 ? 0.14 : -0.04 }); put(b, c, [[x, y], [x + k * r * 0.7, y + r * 1.5], [x + k * r * 0.1, y + r * 1.2]], z - 0.1, { lift: -0.14 }); } put(b, knot, ellipse(x, y, 1.2, 1.2), z + 0.1, { cast: false }); };
export const petal = (c: string, r = 2.7, center?: string): Charm => (b, x, y, z) => bloom(b, "head", c, x, y, r, z, center);
export const pinStar = (c = "#f6d36a", r = 3): Charm => (b, x, y, z) => put(b, c, star(x, y, r), z, { lift: 0.15 });
export const pinHeart = (c = "#e8607c", r = 2.8): Charm => (b, x, y, z) => put(b, c, heart(x, y, r), z, { lift: 0.1 });
export const gem = (c: string, r = 2.2): Charm => (b, x, y, z) => { put(b, "#e9b659", ellipse(x, y, r + 0.9, r + 0.9), z); put(b, c, diamond(x, y, r), z + 0.1, { lift: 0.2 }); };
/** 나란한 실핀 */
export const pins = (c: string, n = 2): Charm => (b, x, y, z) => { for (let i = 0; i < n; i++) b.dot("head", c, Math.round(x / 1.5) - 1, Math.round(y / 1.5) + i * 2 - 1, 3, 1, z); };
export const cross = (c: string): Charm => (b, x, y, z) => { const X = Math.round(x / 1.5), Y = Math.round(y / 1.5); for (const [i, j] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] as const) b.dot("head", c, X + i, Y + j, 1, 1, z); };
export const butterfly = (c: string, c2 = "#fff0d8"): Charm => (b, x, y, z) => { for (const k of [-1, 1]) { put(b, c, [[x, y], [x + k * 4, y - 3.4], [x + k * 4.2, y]], z, { lift: 0.1 }); put(b, c2, [[x, y], [x + k * 3.2, y + 0.4], [x + k * 2.6, y + 3]], z); } b.dot("head", "#3c2c3c", Math.round(x / 1.5) - 1, Math.round(y / 1.5) - 1, 1, 2, z + 0.1); };
export const cherry: Charm = (b, x, y, z) => { put(b, "#6f9a4c", [[x - 0.6, y - 4], [x + 3.6, y - 4.6], [x + 0.8, y - 2.4]], z); for (const k of [-1, 1]) put(b, "#d8384c", ellipse(x + k * 2, y + 0.8, 1.8, 1.8), z + 0.1); };
export const feather = (c: string): Charm => (b, x, y, z) => { put(b, c, [[x, y + 1], [x + 2.4, y - 5], [x + 6, y - 9], [x + 5.4, y - 3], [x + 2, y + 2]], z, { lift: 0.1 }); put(b, "#e9b659", ellipse(x, y, 1.6, 1.6), z + 0.1); };
export const scrunchie = (c: string): Charm => (b, x, y, z) => { for (const k of [-1.6, 0, 1.6]) put(b, c, ellipse(x + k, y, 1.7, 1.9), z, { lift: k ? -0.06 : 0.14 }); };
export const ring = (c = "#e9b659"): Charm => (b, x, y, z) => b.dot("head", c, Math.round(x / 1.5) - 1, Math.round(y / 1.5), 3, 1, z);
export const at = (spot: Spot, charm: Charm, dx = 0, dy = 0): Deco => (b) => { for (const [x, y] of SPOTS[spot][b.facing]) charm(b, x + (b.facing === "back" ? -dx : dx), y + dy, Z.hair + 6); };
/** 머리띠 */
export const band = (c: string, wide = 1.8): Deco => (b) => {
  if (b.facing === "side") return put(b, c, [[21.4, 7.6], [21.4 + wide, 7.6], [22.4 + wide, 14], [21 + wide, 20], [21, 20], [22, 14]], Z.hair + 4, { lift: 0.1 });
  const y = b.facing === "front" ? 12.6 : 9.6, arc = (r: number, up: number): Point[] => Array.from({ length: 13 }, (_, i) => { const a = Math.PI + (i / 12) * Math.PI; return [24 + r * Math.cos(a), y + 5 + up * Math.sin(a)] as const; });
  put(b, c, [...arc(10, 8.6), ...arc(9.6, 8.6 - wide).reverse()], Z.hair + 4, { lift: 0.1 });
};
/** 땋아서 두른 머리띠 */
export const plaitBand: Deco = (b) => { const n = b.facing === "side" ? 5 : 8; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = Math.PI + t * Math.PI, [x, y] = b.facing === "side" ? [22 + Math.sin(t * 3) * 1.2, 8.4 + t * 11] : [24 + 9.4 * Math.cos(a), 18 + 8.6 * Math.sin(a)]; put(b, b.colors.hair, ellipse(x, y, 2.2, 1.7), Z.hair + 3, { lift: i % 2 ? 0.26 : -0.08 }); } };
/** 앞에 늘어뜨린 가는 땋은 머리 */
export const plait = (spot: "L" | "R" | "two", to = 34, c = "#e9b659"): Deco => (b) => { if (b.facing === "back") return; for (const x of b.facing === "side" ? (spot === "R" ? [] : [25]) : spot === "two" ? [15.4, 32.6] : [spot === "L" ? 32.6 : 15.4]) { for (let y = 18, i = 0; y < to; y += 2.6, i++) put(b, b.colors.hair, ellipse(x + (i % 2 ? 0.5 : -0.5), y, 1.9, 1.7), Z.hair + 2, { lift: i % 2 ? 0.2 : -0.1 }); ring(c)(b, x, to, Z.hair + 3); } };
/** 반짝이는 점 */
export const glint = (c: string, spots: readonly (readonly [number, number])[]): Deco => (b) => spots.forEach(([x, y], i) => b.spark("head", c, b.facing === "front" ? x : b.facing === "back" ? 31 - x : 9 + Math.round((x - 8) * 0.5), y, i % 2 ? 1 : 0));
/** 앞머리에 넣은 다른 색 가닥. L이면 옆에서도 보인다. */
export const streak = (c: string, where: "L" | "R" | "both" = "both", to = 0): Deco => (b) => {
  if (b.facing === "back") return;
  const lock: Point[] = [[29.6, 11.6], [32, 13], [33.2, 18], [33.2, to || 22], [31.4, (to || 22) + 1.4], [30.6, 18]];
  if (b.facing === "side") { if (where !== "R") put(b, c, [[26, 10], [28.6, 10.6], [28, 16], [26.4, 21], [24.8, to || 22], [24.6, 17]], Z.hair + 1, { grain: "silk", part: 17 }); return; }
  if (where !== "R") put(b, c, lock, Z.hair + 1, { grain: "silk" });
  if (where !== "L") put(b, c, mirror(lock), Z.hair + 1, { grain: "silk" });
};
/** 정수리의 더듬이 머리 */
export const ahoge = (n = 1): Deco => (b) => { const x = b.facing === "side" ? 21 : 24; put(b, b.colors.hair, [[x - 1.2, 9.6], [x + 0.6, 4], [x + 5, 1.6], [x + 8, 4], [x + 4.4, 4.4], [x + 1.8, 9.6]], Z.hair + 1, { lift: 0.14 }); if (n > 1) put(b, b.colors.hair, [[x - 2, 9.8], [x - 4, 5], [x - 8, 3.6], [x - 5, 7], [x - 0.4, 10]], Z.hair + 1); };

// ---- 묶은 머리 ----
type Place = "sideHigh" | "twinTop" | "high" | "mid" | "low" | "side" | "twinHigh" | "twinMid" | "twinLow";
type Form = "silk" | "wave" | "coil" | "plait" | "bubble" | "fluff" | "tuft" | "flame" | "wrap" | "cloud" | "fan";
export interface Tail { place: Place; form: Form; /** 묶은 곳에서 끝까지의 길이 */ to: number; w?: number; tie?: Charm; tip?: string; /** wrap에서 감아 내린 끈의 색 */ cord?: string }
/** 앞모습 기준의 길. L은 길이다. 양갈래는 왼쪽 것만 적고 뒤집어 쓴다. */
const ROUTE: Record<Place, Record<Brush["facing"], (L: number) => readonly Point[]>> = {
  high: { front: (L) => [[27, 8], [33, 3], [38.6, 7], [39.6, 8 + L * 0.5], [38.4, 8 + L]], back: (L) => [[24, 7], [24, 12], [24.8, 7 + L * 0.6], [24, 7 + L]], side: (L) => [[16.6, 8], [10.4, 4.6], [5.6, 9], [5.2, 8 + L * 0.5], [6.6, 8 + L]] },
  mid: { front: (L) => [[31, 13], [36, 14.6], [37.4, 14 + L * 0.5], [36.6, 13 + L]], back: (L) => [[24, 13], [24, 18], [24.6, 13 + L * 0.6], [24, 13 + L]], side: (L) => [[15, 13], [10, 14.6], [8.4, 14 + L * 0.5], [9.4, 13 + L]] },
  low: { front: (L) => [[31, 25], [32.4, 29], [32.2, 24 + L * 0.7], [31, 24 + L]], back: (L) => [[24, 24.6], [24.4, 29], [24, 24 + L]], side: (L) => [[17, 24.6], [14.4, 29], [14, 24 + L]] },
  side: { front: (L) => [[32.6, 21.6], [34.4, 26], [34, 21 + L * 0.7], [32.6, 21 + L]], back: (L) => [[15.4, 21.6], [13.6, 26], [14, 21 + L * 0.7], [15.4, 21 + L]], side: (L) => [[21.4, 22], [20.8, 27], [21.6, 21 + L]] },
  sideHigh: { front: (L) => [[32.6, 9.6], [38, 7.6], [41.4, 12], [41.8, 9 + L * 0.6], [40, 9 + L]], back: (L) => [[15.4, 9.6], [10, 7.6], [6.6, 12], [6.2, 9 + L * 0.6], [8, 9 + L]], side: (L) => [[18.6, 10], [13.4, 9.6], [10.6, 15], [11, 9 + L]] },
  twinTop: { front: (L) => [[19.6, 7.8], [15.6, 1.8], [9.4, 3.6], [6.6, 10], [7.6, 6 + L]], back: (L) => [[19.6, 7.8], [15.6, 1.8], [9.4, 3.6], [6.6, 10], [7.6, 6 + L]], side: (L) => [[19.6, 7.6], [14.4, 2.2], [9, 5.4], [7.6, 12], [8.8, 6 + L]] },
  twinHigh: { front: (L) => [[15.6, 10], [10.4, 8.6], [6.6, 13], [6, 10 + L * 0.6], [7.6, 10 + L]], back: (L) => [[15.6, 10], [10.4, 8.6], [6.6, 13], [6, 10 + L * 0.6], [7.6, 10 + L]], side: (L) => [[18, 10], [13, 10.4], [11, 16], [11.4, 10 + L]] },
  twinMid: { front: (L) => [[14.6, 17], [10.6, 18.4], [9, 23], [9.6, 17 + L]], back: (L) => [[14.6, 17], [10.6, 18.4], [9, 23], [9.6, 17 + L]], side: (L) => [[18.4, 17], [15, 19.4], [14.8, 17 + L]] },
  twinLow: { front: (L) => [[15.4, 24.6], [13.6, 28.6], [14.4, 24 + L]], back: (L) => [[16.4, 24.6], [15, 29], [15.6, 24 + L]], side: (L) => [[20.4, 25], [20, 30], [20.8, 24 + L]] },
};
/** 꺾인 길을 같은 간격의 점으로 나눈다. */
const along = (route: readonly Point[], n: number): Point[] => {
  const gaps = route.slice(1).map(([x, y], i) => Math.hypot(x - route[i]![0], y - route[i]![1])), total = gaps.reduce((a, c) => a + c, 0);
  return Array.from({ length: n }, (_, k) => { let d = (total * k) / (n - 1), i = 0; while (i < gaps.length - 1 && d > gaps[i]!) d -= gaps[i++]!; const [a, c] = [route[i]!, route[i + 1]!], t = Math.min(1, d / (gaps[i]! || 1)); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t] as const; });
};
const SLIM = [0.42, 0.82, 1, 1, 0.92, 0.74, 0.5, 0.12];
function strand(b: Brush, route: readonly Point[], { form, w = 3, tie, tip, cord = "#e8607c" }: Tail, z: number) {
  const hair = b.colors.hair, ys = route.map((p) => p[1]), bottom = Math.max(...ys), top = Math.min(...ys), fade = tip ? { to: tip, from: top + (bottom - top) * 0.45, until: bottom } : undefined, span = route.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - route[i]![0], y - route[i]![1]), 0);
  const ribbon = (dx: (i: number) => number) => { const pts = along(route, 8), edge = (k: number): Point[] => pts.map(([x, y], i) => { const [px, py] = pts[Math.max(0, i - 1)]!, [nx, ny] = pts[Math.min(7, i + 1)]!, l = Math.hypot(nx - px, ny - py) || 1; return [x + dx(i) - ((ny - py) / l) * w * SLIM[i]! * k, y + ((nx - px) / l) * w * SLIM[i]! * k] as const; }); put(b, hair, [...edge(1), ...edge(-1).reverse()], z, { grain: "silk", soft: true, fade, part: route[1]![0] / 1.5 }); };
  if (form === "silk") ribbon(() => 0);
  if (form === "flame") { const pts = along(route, 13), side = (k: number): Point[] => pts.map(([x, y], i) => [x + k * w * (i % 2 ? 1.5 : 0.7) * (1.06 - i / 13), y + (i % 2 ? 2.4 : 0)] as const); put(b, hair, [...side(1), ...side(-1).reverse()], z, { grain: "silk", fade, part: route[1]![0] / 1.5 }); }
  if (form === "wrap") { ribbon(() => 0); const pts = along(route, Math.max(4, Math.round(span / 4.4))); pts.slice(1, -1).forEach(([x, y], i) => { const k = i % 2 ? 1 : -1, r = w * 0.95; put(b, cord, [[x - r, y - k * 1.3], [x + r, y + k * 1.3], [x + r, y + k * 1.3 + 1.5], [x - r, y - k * 1.3 + 1.5]], z + 0.2, { cast: false }); }); }
  if (form === "cloud") { const n = Math.max(2, Math.round(span / 5.4)), pts = along(route, n + 1); pts.slice(1).forEach(([x, y], i) => { const r = w * (1.5 - (i / n) * 0.55); for (const [dx, dy] of [[-r * 0.6, 0.6], [r * 0.6, 0.2], [0, -r * 0.4]] as const) put(b, hair, ellipse(x + dx, y + dy, r * 0.8, r * 0.76), z + (n - i) * 0.05, { grain: "hair", lift: dx < 0 ? 0.1 : -0.05, fade }); }); }
  if (form === "fan") { const [x, y] = route[0]!, dx = route.at(-1)![0] - x, d = Math.abs(dx) < 1.5 ? 0 : Math.sign(dx), n = w * 3.1; for (const k of [-2, 2, -1, 1, 0]) { const a = d * 0.62 + k * (d ? 0.42 : 0.62), tx = x + Math.sin(a) * n, ty = y - Math.cos(a) * n, px = Math.cos(a) * 1.7, py = Math.sin(a) * 1.7; put(b, hair, [[x - px * 0.6, y - py * 0.6], [(x + tx) / 2 - px, (y + ty) / 2 - py - 0.8], [tx + Math.sin(a) * 1.4, ty + 2.2], [(x + tx) / 2 + px, (y + ty) / 2 + py - 0.2], [x + px * 0.6, y + py * 0.6]], z - Math.abs(k) * 0.05, { grain: "silk", lift: 0.1 - Math.abs(k) * 0.08, fade }); } }
  if (form === "wave") { ribbon((i) => (i < 2 ? 0 : i % 2 ? 1.3 : -1.3)); }
  if (form === "tuft") { const [x, y] = route[0]!, [ex, ey] = route.at(-1)!; for (const k of [-1, 0, 1]) put(b, hair, [[x - 1.2, y], [ex + k * 3.6, ey - Math.abs(k) * 2], [x + 1.6, y + 0.6]], z - Math.abs(k) * 0.1, { grain: "silk", lift: -k * 0.12, fade }); }
  if (form === "coil" || form === "plait" || form === "fluff") {
    const gap = form === "coil" ? 3.1 : form === "plait" ? 2.9 : 3.7, pts = along(route, Math.max(3, Math.round(span / gap) + 1)), off = form === "coil" ? 1 : form === "plait" ? 0.8 : 1.5;
    pts.forEach(([x, y], i) => { const t = i / (pts.length - 1), k = i % 2 ? 1 : -1, r = w * (form === "plait" ? 0.92 - t * 0.3 : form === "coil" ? 1.18 - t * 0.55 : 1.16 - t * 0.3); put(b, hair, ellipse(x + k * off, y, r, form === "fluff" ? r * 0.94 : r * 0.76), z + (pts.length - i) * 0.01, { lift: k * (form === "plait" ? 0.16 : 0.12), grain: form === "fluff" ? "hair" : "smooth", fade }); });
    if (form === "plait") { const [x, y] = pts.at(-1)!; put(b, hair, [[x - 1, y], [x + 1, y], [x + 1.8, y + 4], [x, y + 3.2], [x - 1.8, y + 4]], z, { fade }); (tie ?? ring())(b, x, y + 0.6, z + 1); return; }
  }
  if (form === "bubble") { const n = Math.max(2, Math.round(span / 8.4)), pts = along(route, n * 2 + 1); for (let i = 0; i < n; i++) { const [x, y] = pts[i * 2 + 1]!; put(b, hair, ellipse(x, y, w * (1.42 - i * 0.1), 4.3), z, { grain: "silk", part: x / 1.5, ring: (y - 2) / 1.5, fade }); } for (let i = 1; i <= n; i++) { const [x, y] = pts[i * 2]!; b.dot("head", tip ? "#fff0d8" : "#e9b659", Math.round(x / 1.5) - 1, Math.round(y / 1.5), 2, 1, z + 0.5); } const [x, y] = pts.at(-1)!; put(b, hair, [[x - 1, y], [x + 1, y], [x + 2, y + 4], [x, y + 3], [x - 2, y + 4]], z - 0.1, { fade }); }
  const [x, y] = route[0]!; (tie ?? scrunchie("#d97a62"))(b, x, y, Math.max(z, Z.hair) + 3);
}
const TAIL_Z: Record<Place, Record<Brush["facing"], number>> = { sideHigh: { front: Z.hair - 1, back: Z.hair - 1, side: Z.hair + 1 }, twinTop: { front: Z.hair - 1, back: Z.hair + 1, side: Z.hair + 1 }, high: { front: Z.behind, back: Z.hair + 2, side: Z.hair - 1 }, mid: { front: Z.behind, back: Z.hair + 2, side: Z.hair - 1 }, low: { front: Z.neck, back: Z.hair + 2, side: Z.cape }, side: { front: Z.hair + 1, back: Z.cape, side: Z.hair + 1 }, twinHigh: { front: Z.hair - 1, back: Z.hair - 1, side: Z.hair + 1 }, twinMid: { front: Z.hair - 1, back: Z.hair - 1, side: Z.hair + 1 }, twinLow: { front: Z.neck, back: Z.hair + 2, side: Z.hair + 1 } };
const drawTail = (b: Brush, tail: Tail) => { const route = ROUTE[tail.place][b.facing](tail.to), z = TAIL_Z[tail.place][b.facing]; strand(b, route, tail, z); if (tail.place.startsWith("twin") && b.facing !== "side") strand(b, route.map(([x, y]) => [48 - x, y] as const), tail, z); };

/** 동그랗게 말아 올린 머리 */
type Bun = "top" | "twin" | "low" | "ears" | "side";
const BUNS: Record<Bun, Record<Brush["facing"], readonly Point[]>> = {
  top: { front: [[24, 5.4]], back: [[24, 5.4]], side: [[20, 5.6]] }, twin: { front: [[14.4, 8.4], [33.6, 8.4]], back: [[14.4, 8.4], [33.6, 8.4]], side: [[18.4, 7.6]] },
  low: { front: [], back: [[24, 23.6]], side: [[14.4, 23]] }, ears: { front: [[12, 20], [36, 20]], back: [[12, 20], [36, 20]], side: [[20.4, 20]] }, side: { front: [[34, 21.6]], back: [[14, 21.6]], side: [[20, 22]] },
};
export const bun = (place: Bun, r = 4, { charm, twist = "round" as "round" | "knot" | "loose" }: { charm?: Charm; twist?: "round" | "knot" | "loose" } = {}): Deco => (b) => {
  for (const [x, y] of BUNS[place][b.facing]) {
    const z = place === "low" || place === "side" || b.facing === "side" ? Z.hair + 2 : Z.hair - 1;
    put(b, b.colors.hair, ellipse(x, y, r, r * 0.94), z, { grain: "silk", part: x / 1.5 - 1, ring: (y - r + 1.4) / 1.5 });
    if (twist === "knot") put(b, b.colors.hair, ellipse(x + 0.6, y - 0.4, r * 0.5, r * 0.46), z + 0.1, { lift: 0.24 });
    if (twist === "loose") for (const [dx, dy] of [[-r - 1.6, -1], [r + 1.4, -2.4], [r * 0.4, -r - 2], [-r * 0.6, -r - 1.4]] as const) put(b, b.colors.hair, [[x + dx * 0.4 - 0.9, y + dy * 0.4], [x + dx, y + dy], [x + dx * 0.4 + 0.9, y + dy * 0.4 + 0.6]], z - 0.1);
    charm?.(b, x, y + r * 0.8, Z.hair + 5);
  }
};

// ---- 머리 전체 ----
export interface Cut {
  bangs: Bangs;
  /** 부풀린 정도 */
  v?: number;
  /** 귀 앞 옆머리의 모양과 끝나는 높이 */
  lock?: readonly [shape: "plain" | "in" | "out" | "wave" | "coil" | "thin" | "step" | "flame", to: number];
  /** 뒷머리. 끝 모양, 끝나는 높이, 끝의 절반 너비, 물결 */
  back?: readonly [end: "blunt" | "layer" | "point" | "flip" | "curl" | "round" | "jag" | "notch" | "slope" | "jelly", to: number, spread?: number, wave?: number];
  /** 정수리의 삐친 갈래. [뿌리 x, y, 끝 x, y, 절반 너비] */
  spikes?: readonly (readonly [number, number, number, number, number])[];
  /** 동글동글하게 볶은 머리의 구슬 크기 */
  perm?: number;
  /** 옆과 뒤를 바짝 민 머리 */
  shaved?: boolean;
  tails?: readonly Tail[];
  deco?: readonly Deco[];
  /** 끝으로 번지는 색 */
  tip?: string;
  /** 뒷머리 안쪽의 숨은 색 */
  inner?: string;
}

export const dome = (v: number, cx = 24, bottom = 18.5): Point[] => Array.from({ length: 17 }, (_, i) => { const a = Math.PI + (i / 16) * Math.PI; return [cx + (8.9 + v) * Math.cos(a), Math.min(bottom, 18.5 + (9.7 + v) * Math.sin(a))] as const; });
/** 뒷머리 덩어리의 양옆과 밑단. 왼쪽 위에서 시작해 오른쪽 위에서 끝난다. */
function fall(cx: number, top: number, from: number, [end, to, spread = 9, wave = 0]: NonNullable<Cut["back"]>): Point[] {
  const rows = 12, short = (k: number) => (end === "slope" && k > 0 ? 9 : 0), flip = end === "flip" ? 3.4 : 0, half = (t: number) => end === "jelly" ? (from + (to - from) * t < 29 ? spread + 1.4 - Math.abs(24 - from - (to - from) * t) * 0.1 : spread * 0.62) : top + (spread - top) * t + flip * Math.max(0, t - 0.7) * 3.3 - (end === "round" ? Math.max(0, t - 0.72) * 9 : 0), sway = (t: number) => wave * Math.sin(t * Math.PI * (to > 36 ? 5 : 3));
  const edge = (k: number) => Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows; return [cx + k * (half(t) + sway(t)), from + (to - short(k) - (end === "point" ? 7 : 1.6) - from) * t] as const; }), w = half(1);
  const hem: Point[] = end === "jag" ? Array.from({ length: 9 }, (_, i) => [cx - w + (w * 2 * (i + 1)) / 10, i % 2 ? to - 6.4 : to + (i % 4 ? -1 : 0.6)] as const) : end === "notch" ? [[cx - w * 0.62, to + 0.4], [cx - w * 0.2, to - 5], [cx, to - 11], [cx + w * 0.2, to - 5], [cx + w * 0.62, to + 0.4]] : end === "slope" ? [[cx - w * 0.9, to], [cx + w * 0.9, to - 9]] : end === "point" ? [[cx - w * 0.5, to - 3], [cx, to + 0.6], [cx + w * 0.5, to - 3]] : end === "layer" || end === "flip" || end === "jelly" ? Array.from({ length: 11 }, (_, i) => [cx - w + (w * 2 * (i + 1)) / 12, i % 2 ? to - 2.4 : to + (i % 4 ? 0.4 : -0.4)] as const) : [[cx - w * 0.94, to], [cx + w * 0.94, to]];
  return [...edge(-1), ...hem, ...edge(1).reverse()];
}

export const coif = (id: string, { bangs, v = 0.3, lock, back = ["layer", 25], spikes = [], perm, shaved, tails = [], deco = [], tip, inner }: Cut): DrawnPart => ({
  id, slot: "hair",
  draw(b) {
    const { facing, colors: { hair } } = b, [, to] = back, long = to > 28, silk = (part = PARTING[bangs] ?? 16): Paint => ({ grain: perm ? "hair" : "silk", part }), ringY = 7.4 - v * 0.4, fade = tip ? { to: tip, from: 20 + (to - 20) * 0.4, until: to - 1 } : undefined;
    const front = BANGS[bangs] as readonly Point[], sideLine = SIDE_BANGS[bangs] ?? BLUNT_SIDE, bottom = shaved ? 14.6 : 18.5;
    for (const [x, y, tx, ty, w] of spikes) put(b, hair, [[x - w, y], [tx, ty], [x + w, y]], Z.hair, { ...silk(), cast: false, fade: tip ? { to: tip, from: y - 1, until: ty + 1 } : undefined });
    const beads = (spots: readonly Point[], z: number = Z.hair) => { if (perm) spots.forEach(([x, y], i) => put(b, hair, ellipse(x, y, perm, perm * 0.94), z + (i % 2) * 0.05, { grain: "hair", lift: i % 2 ? 0.1 : -0.04, fade })); };
    const rim = (cx: number, from = 0, until = 1, n = 9): Point[] => Array.from({ length: n }, (_, i) => { const a = Math.PI + (from + ((until - from) * i) / (n - 1)) * Math.PI; return [cx + (7.8 + v) * Math.cos(a), 17.6 + (8.4 + v) * Math.sin(a)] as const; });
    const hems = (cx: number, w: number, z: number) => { if (back[0] === "curl") for (let i = 0, n = Math.max(2, Math.round(w / 1.9)); i < n; i++) put(b, hair, ellipse(cx - w + (w * 2 * (i + 0.5)) / n, to - 1 + (i % 2), 2.7, 2.6), z + 0.1 + (i % 2) * 0.05, { grain: "smooth", lift: i % 2 ? 0.12 : -0.08, fade }); if (perm && long) beads(Array.from({ length: Math.round((to - 22) / 4) }, (_, i) => [cx - w + 0.4, 22 + i * 4] as const).flatMap(([x, y]) => [[x, y], [2 * cx - x, y]] as Point[]), z + 0.1); };
    if (facing === "front") {
      if (inner && long) put(b, inner, fall(24, 9 + v, 17, back), Z.behind, { grain: "silk", lift: -0.12 });
      else if (to > 24) put(b, hair, fall(24, 9 + v, 17, back), Z.behind, { ...silk(16), lift: -0.26, fade });
      hems(24, back[2] ?? 9, Z.behind);
      if (shaved) for (const m of [false, true]) { const p: Point[] = [[14.9, 13.4], [17.6, 13.4], [17.4, 20.6], [15.6, 21.4], [14.7, 18]]; put(b, hair, m ? mirror(p) : p, Z.hair - 0.2, { lift: -0.55, cast: false }); }
      put(b, hair, [...dome(v, 24, bottom), ...(shaved ? front.map(([x, y]) => [24 + (x - 24) * 0.92, Math.min(y, 19.4)] as const) : front)], Z.hair, { ...silk(), ring: ringY });
      beads(rim(24)); if (perm) beads(front.filter((_, i) => i % 2 === 0).map(([x, y]) => [24 + (x - 24) * 0.92, y - perm * 0.8] as const), Z.hair + 0.2);
      if (lock && !shaved) {
        const [shape, L] = lock, l = 14.7 - v, side: Point[] = shape === "in" ? [[l, 17], [18, 17], [17.8, L - 6], [19.8, L - 1.6], [17.4, L], [l + 0.4, L - 2.4], [l - 0.6, L - 6]] : shape === "out" ? [[l, 17], [18, 17], [17.8, L - 5], [15, L - 0.6], [l - 4, L], [l - 0.8, L - 5]] : shape === "wave" ? [[l, 17], [18, 17], [18.6, 20.6], [17.4, 24], [18.8, L - 5], [16.6, L], [l - 0.8, L - 4.6], [l + 0.6, 24], [l - 0.8, 20.6]] : shape === "step" ? [[l, 17], [18.6, 17], [18.9, L], [l - 0.5, L]] : shape === "flame" ? [[l, 17], [18, 17], [17.4, L - 7], [19.2, L - 4.6], [16.8, L - 3], [16, L], [l - 0.6, L - 3], [l - 2.6, L - 5], [l - 0.6, L - 8]] : shape === "thin" ? [[l + 0.4, 17], [17.2, 17], [17, L - 3], [15.8, L], [l + 0.6, L - 4]] : [[l, 17], [18, 17], [18.3, L - 3.4], [16.4, L], [l + 0.2, L - 3]];
        const coils = (k: number) => { for (let y = 20, i = 0; y < L; y += 2.9, i++) put(b, hair, ellipse(24 + k * (8 + v + (i % 2 ? 0.6 : -0.6)), y, 2.4 - i * 0.12, 1.9), Z.hair + 0.5 - i * 0.01, { lift: i % 2 ? 0.14 : -0.1, fade }); };
        if (shape === "coil") { coils(-1); coils(1); } else { put(b, hair, side, Z.hair, { ...silk(11), soft: shape === "wave", fade }); put(b, hair, mirror(side), Z.hair, { ...silk(21), soft: shape === "wave", lift: -0.12, fade }); }
      }
    } else if (facing === "back") {
      const nape: Point[] = [[15, 19], [16, 24], [19.4, 25.4], [28.6, 25.4], [32, 24], [33, 19]];
      if (shaved) put(b, hair, nape, Z.hair - 0.2, { lift: -0.5, cast: false });
      const body = shaved ? [...dome(v, 24, bottom), [31.6, 17.4], [28, 18.6], [24, 17.6], [20, 18.6], [16.4, 17.4]] as Point[] : [...dome(v), ...(back[0] === "slope" ? fall(24, 9.2 + v, 18.5, back).map(([x, y]) => [48 - x, y] as const) : [...fall(24, 9.2 + v, 18.5, [back[0], Math.max(to, 25), back[2], back[3]])].reverse())];
      put(b, hair, body, Z.hair, { ...silk(16), ring: ringY, fade }); hems(24, back[2] ?? 9, Z.hair);
      if (inner && long) put(b, inner, [[24 - (back[2] ?? 9) + 1, to - 5], [24, to - 7.4], [24 + (back[2] ?? 9) - 1, to - 5], [24 + (back[2] ?? 9) - 0.6, to - 1.4], [24 - (back[2] ?? 9) + 0.6, to - 1.4]], Z.hair + 0.1, { grain: "silk", cast: false });
      beads([...rim(24), ...(shaved ? [] : [[18, 14], [24, 13], [30, 14], [16.6, 20], [22, 19.4], [28, 19.8], [32, 20.4], [19, 24.6], [25, 24.6], [30, 24.8]] as Point[])]);
    } else {
      const cx = 23.4, w = Math.min(5.4, (back[2] ?? 9) * 0.56);
      if (long) { put(b, inner ?? hair, fall(18.2, 4.4 + v / 2, 18, [back[0], to, w, (back[3] ?? 0) * 0.7]), Z.cape, { ...silk(12), lift: -0.08, fade: inner ? undefined : fade }); if (inner) put(b, hair, fall(17, 4 + v / 2, 18, ["layer", to - 5, w * 0.8]), Z.cape + 0.1, { ...silk(12), fade }); hems(18.2, w, Z.cape + 0.2); }
      const nape = Math.min(Math.max(to, 24), 28), ear = lock ? Math.min(lock[1], 30) : 20;
      if (shaved) { put(b, hair, [[14.8, 14], [25.4, 14], [25.2, 20.4], [22.6, 19.6], [21.6, 23.6], [17.4, 24], [14.9, 20]], Z.hair - 0.2, { lift: -0.5, cast: false }); put(b, hair, [...dome(v, cx, bottom), ...sideLine.map(([x, y]) => [x, Math.min(y, 19)] as const).slice(0, 3), [24, 15.4], [17, 15.8]], Z.hair, { ...silk(14), ring: ringY }); }
      else put(b, hair, [...dome(v, cx), ...sideLine, [24.8, Math.max(20.4, ear)], [22.4, Math.max(19.4, ear - 1.4)], [21.4, nape - 1], [17.5, nape], [14.4 - v * 0.8, nape - 3]], Z.hair, { ...silk(14), ring: ringY, fade: long ? undefined : fade });
      beads([...rim(cx), ...(shaved ? [] : [[17, 14], [22.6, 13], [16.4, 19.6], [21, 18.6], [18.6, 23.6]] as Point[])]);
      if (lock?.[0] === "coil") for (let y = 20, i = 0; y < lock[1]; y += 2.9, i++) put(b, hair, ellipse(23.4 + (i % 2 ? 0.6 : -0.6), y, 2.4 - i * 0.12, 1.9), Z.hair + 0.5 - i * 0.01, { lift: i % 2 ? 0.14 : -0.1, fade });
    }
    for (const t of tails) drawTail(b, { tip, ...t });
    for (const d of deco) d(b);
  },
});
