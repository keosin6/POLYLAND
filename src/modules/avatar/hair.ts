import { ellipse, mirror, type Point } from "./shading";
import { Z, type Brush, type DrawnPart, type Paint } from "./sprite";

interface HairStyle {
  /** 앞머리의 아래쪽 선. 오른쪽 귀 앞에서 왼쪽 귀 앞으로 간다. */
  fringe: readonly Point[];
  /** 옆모습의 앞머리 선. 얼굴 앞에서 귀 쪽으로 간다. */
  sideFringe?: readonly Point[];
  /** 부풀린 정도 */
  volume?: number;
  /** 귀 앞 옆머리가 끝나는 높이. 0이면 없다. */
  lock?: number;
  /** 뒷머리가 끝나는 높이. 27이면 목덜미까지 */
  length: number;
  /** 뒷머리 끝의 절반 너비 */
  spread?: number;
  wave?: number;
  /** 뒷머리 끝의 갈래 수 */
  tips?: number;
  /** 정수리의 삐친 갈래 */
  spikes?: readonly Point[][];
  /** 끝으로 갈수록 번지는 색 */
  tip?: string;
  extra?(b: Brush): void;
}

const SHEEN = 12;
const strands: Paint = { grain: "hair" };

/** 정수리의 둥근 선. 왼쪽 귀에서 오른쪽 귀로 간다. */
const crown = (volume: number, cx = 24): Point[] => Array.from({ length: 17 }, (_, i) => {
  const a = Math.PI + (i / 16) * Math.PI;
  return [cx + (8.9 + volume) * Math.cos(a), 18.5 + (9.7 + volume) * Math.sin(a)] as const;
});

/** 뒷머리 덩어리. 물결과 끝 갈래를 넣는다. */
function mass(cx: number, top: number, spread: number, from: number, to: number, wave = 0, tips = 4): Point[] {
  const rows = 12, half = (t: number) => top + (spread - top) * t, sway = (t: number) => wave * Math.sin(t * Math.PI * 4);
  const left = Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows; return [cx - half(t) - sway(t), from + (to - 2 - from) * t] as const; });
  const right = Array.from({ length: rows + 1 }, (_, i) => { const t = 1 - i / rows; return [cx + half(t) + sway(t), from + (to - 2 - from) * t] as const; });
  const end = Array.from({ length: tips * 2 - 1 }, (_, i) => [cx - spread + (spread * 2 * (i + 1)) / (tips * 2), i % 2 ? to - 2 : to + (i % 4 ? 0 : 0.6)] as const);
  return [...left, ...end, ...right];
}

/** 묶은 머리 한 갈래. 점을 따라가며 너비가 변한다. */
export function tail(b: Brush, path: readonly (readonly [x: number, y: number, half: number])[], paint: Paint = {}) {
  b.shape("head", b.colors.hair, [...path.map(([x, y, h]) => [x - h, y] as const), ...[...path].reverse().map(([x, y, h]) => [x + h, y] as const)], { ...strands, soft: true, ...paint });
}

export const hair = (id: string, style: HairStyle): DrawnPart => ({
  id,
  slot: "hair",
  draw(b) {
    const { facing, shape, colors: { hair: color } } = b;
    const { fringe, volume = 0, lock = 23, length, spread = 8.5, wave = 0, tips = 4, spikes = [] } = style;
    const fade = style.tip ? { to: style.tip, from: 22 + (length - 22) * 0.3, until: length - 2 } : undefined;
    if (facing === "front") {
      if (length > 24) shape("head", color, mass(24, 9 + volume, spread, 17, length, wave, tips), { ...strands, z: Z.behind, lift: -0.3, fade });
      for (const s of spikes) shape("head", color, s, { ...strands, cast: false });
      shape("head", color, [...crown(volume), ...fringe], { ...strands, ring: (SHEEN - volume * 0.5) * 0.62 });
      if (lock) {
        const side: Point[] = [[14.7 - volume, 17], [18, 17], [18.3, lock - 3.5], [16.4, lock], [14.9 - volume, lock - 3]];
        shape("head", color, side, { ...strands, fade });
        shape("head", color, mirror(side), { ...strands, lift: -0.15, fade });
      }
    } else if (facing === "back") {
      for (const s of spikes) shape("head", color, s, { ...strands, cast: false });
      const down = mass(24, 9.3 + volume, spread, 18.5, Math.max(length, 25), wave, tips);
      shape("head", color, [...crown(volume), ...[...down].reverse()], { ...strands, fade, ring: (SHEEN - volume * 0.5) * 0.62 });
    } else {
      const sideFringe = style.sideFringe ?? [[32.2, 19.8], [30, 18.4], [29, 20.4], [27, 18.2], [25.6, 21]];
      for (const s of spikes) shape("head", color, s, { ...strands, cast: false });
      if (length > 28) shape("head", color, mass(18.2, 4.2 + volume / 2, Math.min(5, spread * 0.6), 18, length, wave, 2), { ...strands, z: Z.cape, lift: -0.1, fade });
      const nape = Math.min(Math.max(length, 24), 28);
      shape("head", color, [...crown(volume, 23.4), ...sideFringe, [24.6, Math.max(20, lock || 20)], [22.6, Math.max(19, (lock || 20) - 1)], [21.4, nape - 1], [17.5, nape], [14.4 - volume * 0.8, nape - 3]], { ...strands, ring: (SHEEN - volume * 0.5) * 0.62 });
    }
    style.extra?.(b);
  },
});

export const tie = (b: Brush, color: string, x: number, y: number, z?: number) => { b.rect("head", color, x, y, 3, 2, z ?? Z.hair + 2); b.rect("head", "#fff0d8", x, y, 1, 1, z ?? Z.hair + 2); };
export const ball = (b: Brush, x: number, y: number, r: number, paint: Paint = {}) => b.shape("head", b.colors.hair, ellipse(x, y, r, r), { ...strands, ring: (y - r + 1) * 0.67, ...paint });
/** 땋은 마디들 */
export const braid = (b: Brush, knots: readonly Point[], z: number, tieColor: string) => {
  knots.forEach(([x, y], i) => b.shape("head", b.colors.hair, ellipse(x, y, 2.6 - i * 0.18, 2.1), { grain: "smooth", z }));
  const [x, y] = knots.at(-1)!;
  tie(b, tieColor, Math.round(x) - 1, Math.round(y) + 2, z + 1);
};

// 앞머리 선 모음. 오른쪽에서 왼쪽으로.
export const STRAIGHT: Point[] = [[33, 19.5], [31, 20.5], [29.5, 19], [28, 20.6], [26, 19.2], [24, 20.6], [22, 19.2], [20, 20.6], [18.5, 19], [17, 20.5], [15, 19.5]];
export const SWEPT: Point[] = [[33.2, 20], [31, 20.5], [29.8, 18], [27, 17.4], [24.5, 18.4], [22.6, 20.8], [21, 19], [19, 21.6], [17.6, 19.4], [15, 21]];
export const PARTED: Point[] = [[33.2, 21.5], [31.4, 20.6], [30.4, 20], [28, 19], [25.4, 16.4], [23.8, 16.6], [21.4, 19.4], [19, 20.4], [17.4, 20.6], [14.8, 21.5]];
export const JAGGED: Point[] = [[33.2, 19], [31.6, 21.4], [30, 18.4], [28.4, 21], [26.4, 17.8], [24.4, 21.6], [22.6, 18], [20.4, 21.2], [18.8, 18.4], [17, 21.4], [15, 19]];
export const HIGH: Point[] = [[33, 18], [31, 17.4], [29, 15.6], [24, 14.6], [19, 15.6], [17, 17.4], [15, 18]];
export const ONE_SIDE: Point[] = [[33.2, 19], [31.4, 18.4], [30, 16.4], [28, 18], [26, 18.6], [24, 21.4], [22, 23], [20.6, 20.8], [18.6, 23.4], [16.4, 21.6], [14.8, 22]];

export const spikesOf = (...tips: (readonly [x: number, y: number, tipX: number, tipY: number, w: number])[]): Point[][] => tips.map(([x, y, tx, ty, w]) => [[x - w, y], [tx, ty], [x + w, y]]);

// ---- 기본: 남자 머리 ----
export const shortHair = hair("hair.short-chestnut", { fringe: SWEPT, lock: 21.5, length: 24.6 });
export const partedShort = hair("hair.part", { fringe: PARTED, lock: 22.5, length: 25, volume: 0.4 });
export const sweptShort = hair("hair.side-sweep", { fringe: ONE_SIDE, lock: 22, length: 24.8, volume: 0.6, spikes: [[[24, 9.6], [30.4, 6.6], [32, 12]]] });
export const cropHair = hair("hair.crop", { fringe: HIGH, lock: 20, length: 24, volume: -0.5, sideFringe: [[31.6, 17.6], [29, 16.4], [26, 17.4], [25.4, 19]] });
export const messyHair = hair("hair.messy", { fringe: JAGGED, lock: 23.5, length: 26, volume: 0.2, spikes: [[[15, 15], [13.4, 11], [19, 9]], [[19, 10.6], [20.4, 6.4], [25, 9.4]], [[24, 9.6], [27.6, 5.6], [30, 10]], [[29, 10], [34.4, 10.4], [33, 15.4]], [[14.6, 21], [12.8, 18.4], [16, 15]]] });
export const bowlHair = hair("hair.bowl", { fringe: STRAIGHT.map(([x, y]) => [x, y + 0.7] as const), lock: 23, length: 25.6, volume: 0.5 });

// ---- 기본: 여자 머리 ----
export const inkBob = hair("hair.bob-ink", { fringe: STRAIGHT, lock: 27.5, length: 29.5, spread: 10, tips: 5, volume: 0.4 });
export const waveBob = hair("hair.bob-wheat", { fringe: SWEPT, lock: 27, length: 30.5, spread: 10.5, wave: 0.8, tips: 4, volume: 0.6 });
export const longParted = hair("hair.long-part", { fringe: PARTED, lock: 31, length: 40, spread: 9.5, tips: 5, volume: 0.3 });
export const layered = hair("hair.layered", { fringe: ONE_SIDE, lock: 29, length: 34, spread: 10, tips: 5, volume: 0.6, wave: 0.3 });
export const sideTail = hair("hair.side-tail", {
  fringe: SWEPT, lock: 25, length: 26, volume: 0.3,
  extra(b) {
    if (b.facing === "side") { tail(b, [[22, 25, 1.6], [21, 30, 2.8], [21.5, 36, 2.4], [22.6, 40, 0.6]]); tie(b, "#d97a62", 21, 26); return; }
    const x = b.facing === "front" ? 32 : 16;
    tail(b, [[x, 25, 1.4], [x + (x > 24 ? 0.8 : -0.8), 30, 2.9], [x, 36, 2.4], [x - (x > 24 ? 1 : -1), 40, 0.6]], { lift: 0.05 });
    tie(b, "#d97a62", x - 1, 26);
  },
});
export const tuckedBob = hair("hair.tucked-bob", {
  fringe: [[33, 18], [31.6, 19], [30, 17.4], [27, 16.6], [23.6, 17.4], [20.8, 20.4], [19, 18.6], [16.8, 21], [15, 19.4]], lock: 0, length: 28.5, spread: 9.8, tips: 4, volume: 0.3,
  extra(b) { if (b.facing !== "back") { b.rect("head", "#f2c868", b.facing === "front" ? 29 : 27, 17, 3, 1); b.rect("head", "#fff0b8", b.facing === "front" ? 29 : 27, 17, 1, 1); } },
});

// ---- 상점 ----
export const ponytail = hair("hair.ponytail", {
  fringe: SWEPT, lock: 25, length: 24.6, volume: 0.2,
  extra(b) {
    if (b.facing === "front") tail(b, [[31, 9, 1.5], [35, 12, 2.6], [36.5, 19, 2.9], [36, 27, 2.2], [35, 31, 0.5]], { z: Z.behind });
    if (b.facing === "back") { tail(b, [[24, 10, 2.2], [24, 16, 4], [24.6, 25, 4], [24, 32, 2.6], [24.6, 36, 0.6]], { z: Z.hair + 1, ring: 10.6 }); tie(b, "#d97a62", 23, 10); }
    if (b.facing === "side") { tail(b, [[15.5, 11, 1.6], [11, 14, 2.8], [9, 21, 3], [10, 29, 2.2], [11.5, 33, 0.5]], { z: Z.hair - 1 }); tie(b, "#d97a62", 14, 11); }
  },
});
export const cloudCurls = hair("hair.cloud", {
  fringe: STRAIGHT, lock: 0, length: 27, spread: 10, volume: 0.8, tips: 4,
  extra(b) {
    const spots: readonly (readonly [number, number, number])[] = b.facing === "side"
      ? [[14.5, 24, 3.6], [13.4, 18, 3.8], [16, 12, 3.8], [21.5, 9, 3.8], [27.5, 10.4, 3.6], [18.6, 26.6, 3]]
      : [[14.4, 25.4, 3.4], [33.6, 25.4, 3.4], [13, 19.6, 3.7], [35, 19.6, 3.7], [14.8, 13.4, 3.8], [33.2, 13.4, 3.8], [20, 9.4, 3.9], [28, 9.4, 3.9], [24, 8.6, 3.6]];
    for (const [x, y, r] of spots) ball(b, x, y, r);
    if (b.facing === "back") for (const [x, y] of [[19, 16], [28.6, 16.6], [23.6, 21.6], [18.6, 25.4], [29.4, 25.6]] as const) ball(b, x, y, 3.6);
  },
});
export const silverLong = hair("hair.silver-long", { fringe: STRAIGHT, lock: 34, length: 46, spread: 10, tips: 6, volume: 0.4 });

// ---- 헤어 상자 ----
export const slickBack = hair("hair.slick", { fringe: HIGH, lock: 20.5, length: 27, volume: 0.7, tips: 3, sideFringe: [[31.4, 17], [28, 15.6], [25.6, 17], [25, 19.6]], spikes: spikesOf([29.6, 11.6, 33.6, 10, 2]) });
export const wolfCut = hair("hair.wolf", { fringe: JAGGED, lock: 28, length: 33.5, spread: 9.2, tips: 5, volume: 1, spikes: [[[14, 16], [12, 11.4], [19, 8.6]], [[29, 8.6], [36, 11.4], [34, 16]], [[20, 9.4], [21, 5.4], [26, 8.8]]] });
export const lowTail = hair("hair.low-tail", {
  fringe: ONE_SIDE, lock: 26, length: 26, volume: 0.3,
  extra(b) {
    if (b.facing === "back") { tail(b, [[24, 25, 1.7], [24, 31, 2.8], [24.4, 39, 2.6], [24, 45, 0.6]], { z: Z.hair + 1 }); tie(b, "#4a6f9c", 23, 26); }
    if (b.facing === "side") { tail(b, [[17.6, 25, 1.6], [15, 30, 2.6], [14, 38, 2.4], [14.6, 44, 0.6]], { z: Z.cape }); tie(b, "#4a6f9c", 16, 25); }
    if (b.facing === "front") { tail(b, [[30, 27, 1.4], [31, 32, 2.3], [30.4, 38, 1.9], [29.6, 41, 0.5]], { z: Z.neck }); tie(b, "#4a6f9c", 30, 30, Z.neck + 1); }
  },
});
export const spikyHair = hair("hair.spiky", { fringe: JAGGED, lock: 22, length: 25.4, volume: 0.8, tips: 5, spikes: spikesOf([16, 15, 10.4, 13.4, 2.8], [17.6, 11, 12.6, 6.4, 3], [22, 9, 20.4, 2.6, 3], [27, 9, 30, 3, 3], [31, 12, 36.4, 7.4, 3], [32.6, 16, 37.4, 15, 2.6]) });
export const flowingLong = hair("hair.flowing", { fringe: PARTED, lock: 37, length: 49, spread: 11.5, wave: 0.9, tips: 6, volume: 0.6, extra(b) { if (b.facing !== "side") for (const x of [17, 30]) b.rect("head", "#f2c868", x, 26, 2, 2, Z.hair + 1); } });
export const halfUp = hair("hair.half-up", {
  fringe: SWEPT, lock: 30, length: 38, spread: 9.6, tips: 5, volume: 0.3, wave: 0.3,
  extra(b) {
    const [x, y] = b.facing === "side" ? [15.6, 14] : [24, 13.6];
    if (b.facing === "front") return;
    b.shape("head", "#7f6bb0", [[x, y], [x - 5, y - 3], [x - 4.6, y + 3.4]], { z: Z.hair + 2 });
    b.shape("head", "#7f6bb0", [[x, y], [x + 5, y - 3], [x + 4.6, y + 3.4]], { z: Z.hair + 2 });
    b.rect("head", "#e6d6f6", Math.round(x) - 1, Math.round(y) - 1, 2, 2, Z.hair + 3);
  },
});
export const twinTails = hair("hair.twin-tails", {
  fringe: STRAIGHT, lock: 25, length: 24.6, volume: 0.2,
  extra(b) {
    const strand = (x: number, out: number, z: number) => tail(b, [[x, 13, 1.6], [x + out * 3.4, 17, 2.8], [x + out * 5, 25, 3.2], [x + out * 4.4, 34, 2.8], [x + out * 5.6, 40, 0.6]], { z, ring: 12 });
    if (b.facing === "side") { strand(17, -0.6, Z.hair + 1); tie(b, "#e08a86", 16, 12); return; }
    strand(16, -1, Z.hair - 1); strand(32, 1, Z.hair - 1);
    tie(b, "#e08a86", 14, 12); tie(b, "#e08a86", 31, 12);
  },
});
export const braidHair = hair("hair.braid", {
  fringe: SWEPT, lock: 25, length: 26, volume: 0.4,
  extra(b) {
    if (b.facing === "front") braid(b, [[31.6, 27], [32, 30.4], [31.8, 33.8], [31.2, 37], [30.8, 40]], Z.hair, "#79a58a");
    if (b.facing === "back") braid(b, [[24, 25.4], [24, 29], [24, 32.6], [24, 36], [24, 39.4]], Z.hair + 1, "#79a58a");
    if (b.facing === "side") braid(b, [[20, 26], [19.6, 29.6], [20, 33], [20.6, 36.4], [21, 39.4]], Z.hair, "#79a58a");
  },
});
export const bunHair = hair("hair.buns", {
  fringe: STRAIGHT, lock: 27, length: 25, volume: 0.2,
  extra(b) {
    const spots = b.facing === "side" ? [[17.4, 8.6]] : [[15.4, 9], [32.6, 9]];
    for (const [x, y] of spots as [number, number][]) { ball(b, x, y, 4, { z: Z.hair - 1 }); tie(b, "#d6594f", Math.round(x) - 1, 11); }
  },
});
export const princessWaves = hair("hair.princess", {
  fringe: SWEPT, lock: 33, length: 44, spread: 11.8, wave: 1.3, tips: 5, volume: 0.9,
  extra(b) {
    if (b.facing === "back") return;
    const x = b.facing === "front" ? 31 : 25;
    b.shape("head", "#e88fa0", ellipse(x, 14.4, 2.3, 2.3), { z: Z.hair + 2 });
    b.rect("head", "#fff0c0", x - 1, 14, 1, 1, Z.hair + 3);
    b.rect("head", "#7d9f63", x - 4, 15, 2, 1, Z.hair + 2);
  },
});
