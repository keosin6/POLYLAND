import { handPoint } from "../hold";
import { bothArms } from "../outfits";
import { ellipse, mirror, type Point } from "../shading";
import { both, front, isSide } from "../splendor";
import { Z, type Anchor, type Brush, type DrawnPart, type Paint } from "../sprite";
import type { Rarity } from "../catalog";
import { back as backPart } from "../wings";

/**
 * 테마 세트를 만드는 도구. 치마, 소매, 어깨, 두건을 조립해 옷마다 윤곽이 달라지게 한다.
 * 좌표는 48x60 밑그림 기준이고, stamp와 heldArt의 글자 그림만 점 단위(32x40)다.
 */
export type Piece = readonly [part: DrawnPart, name: string, rarity: Rarity, hairColor?: string];
export interface ThemeSet { id: string; name: string; pieces: readonly Piece[]; /** 세트에 딸린 신화 등급 효과 */ effect?: readonly [id: string, name: string] }

export const GOLD = "#e9b659", PALE = "#fff0b8", INK = "#1d1826", cloth = "cloth" as const;
export const isBack = (b: Brush) => b.facing === "back";
export const poly = (b: Brush, anchor: Anchor, color: string, points: readonly Point[], z: number, paint?: Paint) => b.shape(anchor, color, points, { z, ...paint });

// ---- 도형 ----
export const star = (x: number, y: number, r: number, q = r * 0.45, n = 5, turn = -90): Point[] => Array.from({ length: n * 2 }, (_, i) => { const a = ((turn + (i * 180) / n) * Math.PI) / 180, k = i % 2 ? q : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const; });
export const diamond = (x: number, y: number, w: number, h = w): Point[] => [[x, y - h], [x + w, y], [x, y + h], [x - w, y]];
export const heart = (x: number, y: number, r: number): Point[] => [[x, y + r], [x - r, y - r * 0.1], [x - r * 0.9, y - r * 0.8], [x - r * 0.4, y - r], [x, y - r * 0.5], [x + r * 0.4, y - r], [x + r * 0.9, y - r * 0.8], [x + r, y - r * 0.1]];
export const crescent = (x: number, y: number, r: number, k = 1): Point[] => [...Array.from({ length: 15 }, (_, i) => { const a = ((60 + i * 17.2) * Math.PI) / 180; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r] as const; }), ...Array.from({ length: 13 }, (_, i) => { const a = ((285 - i * 17.5) * Math.PI) / 180; return [x + (r * 0.36 + Math.cos(a) * r * 0.74) * k, y + Math.sin(a) * r * 0.74] as const; })];
export const cog = (x: number, y: number, r: number, teeth = 8): Point[] => Array.from({ length: teeth * 4 }, (_, i) => { const a = ((i - 0.5) / (teeth * 4)) * Math.PI * 2, k = i % 4 < 2 ? r : r * 0.76; return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const; });
/** 다섯 잎 꽃 */
export const bloom = (b: Brush, anchor: Anchor, color: string, x: number, y: number, r: number, z: number, heartColor = "#ffe08a") => {
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; b.shape(anchor, color, ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.58, r * 0.58), { z, lift: i < 2 || i === 4 ? 0.12 : -0.08 }); }
  b.shape(anchor, heartColor, ellipse(x, y, r * 0.36, r * 0.36), { z: z + 0.1, cast: false });
};

/** 글자 하나가 점 하나인 그림. 둘레에 외곽선을 두른다. 뒷모습에서는 좌우를 뒤집는다. */
export function stamp(b: Brush, anchor: Anchor, rows: readonly string[], colors: Readonly<Record<string, string>>, x: number, y: number, z: number, { flip = isBack(b), line = INK as string | null } = {}) {
  const on = (i: number, j: number) => (rows[j]?.[i] ?? " ") !== " ", w = Math.max(...rows.map((r) => r.length)), at = (i: number) => (flip ? 31 - x - i : x + i);
  for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= w; i++) {
    if (on(i, j)) b.dot(anchor, colors[rows[j]![i]!]!, at(i), y + j, 1, 1, z);
    else if (line && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) b.dot(anchor, line, at(i), y + j, 1, 1, z - 0.1);
  }
}
/** 손에 드는 글자 그림. (gx, gy)는 그림에서 손이 쥐는 칸이다. thin은 실처럼 가늘어 외곽선을 두르지 않는 글자들이다. */
export const heldArt = (id: string, rows: readonly string[], colors: Readonly<Record<string, string>>, gx: number, gy: number, { left = false, thin = "" } = {}): DrawnPart => ({
  id, slot: "hand",
  draw(b) {
    const side = isSide(b), away = isBack(b), anchor: Anchor = side || away !== left ? "armL" : "armR", on = (i: number, j: number) => !(" " + thin).includes(rows[j]?.[i] ?? " "), w = Math.max(...rows.map((r) => r.length)), z = away ? Z.behind + 2 : Z.accessory;
    for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= w; i++) {
      const key = rows[j]?.[i] ?? " ", edge = key === " " && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1));
      if (key === " " && !edge) continue;
      const [u, v] = handPoint(b.facing, left, 0, i - gx, gy - j);
      b.dot(anchor, edge ? INK : colors[key]!, Math.round(16 + u - (u < 0 ? 1 : 0)), Math.round(36 - v), 1, 1, edge ? z - 0.1 : z);
    }
  },
});

// ---- 치마와 자락 ----
const skirtAt = (side: boolean, y: number, from: number, to: number, flare: number): readonly [number, number] => { const k = (y - from) / (to - from); return side ? [20.4 - (0.8 + flare * 0.8) * k, 27.4 + (0.6 + flare * 0.8) * k] : [19.2 - (1.4 + flare) * k, 28.8 + (1.4 + flare) * k]; };
/** 물결치는 밑단. 왼쪽에서 오른쪽으로 간다. */
const wavy = (l: number, r: number, y: number, n: number, deep: number): Point[] => Array.from({ length: n * 6 + 1 }, (_, i) => [l + ((r - l) * i) / (n * 6), y + Math.abs(Math.sin((i / 6) * Math.PI)) * deep] as const);
/** 층층이 겹친 치마. 층마다 밑단이 물결치고, 층 사이에만 그늘이 진다. */
export function tiers(b: Brush, colors: readonly string[], { from = 35, to = 53, flare = 7, lace = null as string | null, z = Z.coat as number } = {}) {
  const n = colors.length, side = isSide(b);
  for (let i = n - 1; i >= 0; i--) {
    const end = from + ((to - from) * (i + 1)) / n, wide = flare * ((i + 1) / n) ** 0.8, [l, r] = skirtAt(side, end, from, end, wide), [tl, tr] = skirtAt(side, from, from, end, wide), waves = Math.max(3, Math.round((r - l) / 4.6)), edge = wavy(l, r, end - 1.6, waves, 2.2), at = z + (n - i) * 0.1;
    b.shape("torso", colors[i]!, [[tl, from], [tr, from], ...[...edge].reverse()], { z: at, grain: cloth, lift: 0.18 });
    if (lace) b.shape("torso", lace, [...edge, ...[...edge].reverse().map(([x, y]) => [x, y - 2] as const)], { z: at + 0.02, cast: false });
  }
}
/** 앞이 갈라진 긴 외투 자락. 안감이 보인다. */
export function tails(b: Brush, color: string, lining: string, to: number, wide: number, trim?: string) {
  const side = isSide(b), away = isBack(b);
  if (side) { b.shape("torso", color, [[20, 34], [26.6, 34], [26, 41], [23.4, to - 3], [18 - wide, to], [17 - wide * 0.4, 42]], { z: Z.coat + 0.5, grain: cloth }); if (trim) b.shape("torso", trim, [[26.6, 36], [26, 41], [23.4, to - 3], [22, to - 2.6], [24.8, 41], [25.4, 36]], { z: Z.coat + 0.6, cast: false }); return; }
  if (away) { b.shape("torso", color, [[19, 34], [29, 34], [31 + wide, to], [25, to - 1], [24, 40], [23, to - 1], [17 - wide, to]], { z: Z.cape, grain: cloth }); if (trim) both(b, "torso", trim, [[17 - wide, to], [23, to - 1], [23, to - 2.6], [17.4 - wide, to - 1.8]], { z: Z.cape + 0.1, cast: false }); return; }
  both(b, "torso", lining, [[20, 35], [23, 35], [20, to - 1], [15 - wide, to - 0.4]], { z: Z.behind + 1, lift: -0.2 });
  both(b, "torso", color, [[18.6, 34], [22.4, 35], [19.4, 43], [17.6 - wide * 0.4, to], [15.4 - wide, to - 1], [17, 41]], { z: Z.coat + 1, grain: cloth });
  if (trim) both(b, "torso", trim, [[22.4, 35], [19.4, 43], [17.6 - wide * 0.4, to], [16.4 - wide * 0.4, to], [18, 42.6], [21.2, 35]], { z: Z.coat + 1.1, cast: false });
}
/** 허리에서 뾰족한 꽃잎이나 깃이 겹겹이 내려온다. */
export function petals(b: Brush, colors: readonly string[], to: number, wide: number, { from = 35, half = 2.6, tip = undefined as string | undefined, z = Z.coat as number } = {}) {
  const [cx, k] = isSide(b) ? [23.8, 0.66] : [24, 1], rows = colors.length;
  for (let r = 0; r < rows; r++) { const n = 5 + (rows - r) % 2, end = to - r * ((to - from) / (rows + 0.6)), w = wide * (1 - r * 0.16); for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1, x = cx + t * w * k, y = end - Math.abs(t) * 2.4; b.shape("torso", colors[r]!, [[cx + t * 3 - 1, from], [cx + t * 3 + 1, from], [x + half * k, y - 5], [x, y], [x - half * k, y - 5]], { z: z + r * 0.2 + (i % 2) * 0.05, lift: i % 2 ? 0.12 : -0.08, fade: tip ? { to: tip, from: end - 9, until: end + 1 } : undefined }); } }
}
/** 주름을 깊게 잡은 넓은 바지나 치마 */
export function pleats(b: Brush, color: string, dark: string, to: number, flare: number, n = 4) {
  const side = isSide(b), [l, r] = skirtAt(side, to, 35, to, flare), [tl, tr] = skirtAt(side, 35, 35, to, flare);
  b.shape("torso", color, [[tl, 35], [tr, 35], [r, to], [l, to]], { z: Z.coat + 0.2 });
  for (let i = 1; i <= n; i++) { const k = i / (n + 1), x = tl + (tr - tl) * k, u = l + (r - l) * k; b.shape("torso", dark, [[x - 0.4, 37], [x + 0.4, 37], [u + 0.8, to], [u - 0.8, to]], { z: Z.coat + 0.3, cast: false }); }
}
/** 해진 자락. 끝이 삐죽삐죽 찢어져 있다. */
export function ragged(b: Brush, color: string, to: number, wide: number, { from = 29, z = undefined as number | undefined, deep = undefined as string | undefined, teeth = 6 } = {}) {
  const side = isSide(b), [l, r] = side ? [12 - wide, 26] : [16 - wide, 32 + wide], [tl, tr] = side ? [19, 25] : [17, 31], edge = Array.from({ length: teeth * 2 + 1 }, (_, i) => [r + ((l - r) * i) / (teeth * 2), i % 2 ? to : to - 4 - ((i * 7) % 5)] as const);
  b.shape("torso", color, [[tl, from], [tr, from], ...edge], { z: z ?? (isBack(b) ? Z.cape : side ? Z.arm + 0.5 : Z.behind), grain: cloth, fade: deep ? { to: deep, from: from + 8, until: to } : undefined });
}
/** 짧고 동그란 호박 바지 */
export const bloomers = (b: Brush, color: string, cuff: string, to = 45) => { for (const [leg, x] of isSide(b) ? ([["legR", 22], ["legL", 24.6]] as const) : ([["legL", 20.4], ["legR", 27.6]] as const)) { b.shape(leg, color, ellipse(x, (36 + to) / 2, 4.4, (to - 34) / 2 + 0.6), { z: Z.coat - 0.5, grain: cloth }); b.shape(leg, cuff, [[x - 3, to - 1.6], [x + 3, to - 1.6], [x + 2.8, to + 0.6], [x - 2.8, to + 0.6]], { z: Z.coat - 0.4 }); } };
/** 비늘처럼 겹친 판 */
export const scales = (b: Brush, a: string, c: string, { from = 31, to = 42, wide = 0, z = (Z.coat + 0.5) as number, size = 1.9 } = {}) => {
  const side = isSide(b); let row = 0;
  for (let y = to; y >= from; y -= size * 1.35, row++) { const k = (y - from) / (to - from || 1), [l, r] = side ? [20.6 - wide * k * 0.6, 27.6 + wide * k * 0.6] : [18.6 - wide * k, 29.4 + wide * k]; for (let x = l + (row % 2 ? size : size * 0.5); x < r; x += size * 1.8) b.shape("torso", row % 2 ? a : c, ellipse(x, y, size, size * 0.95), { z: z + (to - y) * 0.01, lift: 0.08 }); }
};

// ---- 윗옷 ----
/** 앞을 열어 안이 보이는 조끼나 겉옷 */
export const vest = (b: Brush, color: string, to = 40, trim?: string) => {
  const p: Point[] = isSide(b) ? [[20.4, 29.6], [27, 29.4], [27.4, to], [20, to]] : [[18.6, 30], [21, 28.8], [22.4, 34], [21.6, to], [18, to], [19, 35]];
  if (isBack(b)) { b.shape("torso", color, [[18.4, 30], [21, 28.8], [27, 28.8], [29.6, 30], [30, to], [18, to]], { z: Z.coat + 1, grain: cloth }); return; }
  both(b, "torso", color, p, { z: Z.coat + 1, grain: cloth });
  if (trim && !isSide(b)) both(b, "torso", trim, [[21, 28.8], [22.4, 34], [21.6, to], [20.6, to], [21.2, 34]], { z: Z.coat + 1.1, cast: false });
};
export const corset = (b: Brush, color: string, lace: string) => { b.shape("torso", color, isSide(b) ? [[20.4, 32], [27.4, 32], [27, 39], [20.6, 39]] : [[18.8, 32], [24, 33.4], [29.2, 32], [28.6, 37], [24, 41], [19.4, 37]], { z: Z.coat + 1 }); if (!isSide(b)) for (const [i, y] of [22, 23, 24, 25].entries()) { b.dot("torso", lace, 15, y, 2, 1, Z.coat + 2); if (i % 2) { b.dot("torso", lace, 14, y, 1, 1, Z.coat + 2); b.dot("torso", lace, 17, y, 1, 1, Z.coat + 2); } } };
/** 앞뒤로 늘어뜨린 긴 천 */
export const tabard = (b: Brush, color: string, edge: string, to: number, half = 3.4, z = Z.coat + 1.5) => { if (isSide(b)) { for (const x of [18.4, 26]) b.shape("torso", color, [[x, 34], [x + 2.4, 34], [x + 3, to], [x - 0.4, to]], { z, grain: cloth }); return; } b.shape("torso", edge, [[24 - half, 29.4], [24 + half, 29.4], [24 + half + 0.8, to - 2], [24, to + 1.4], [24 - half - 0.8, to - 2]], { z }); b.shape("torso", color, [[24 - half + 1.2, 29.4], [24 + half - 1.2, 29.4], [24 + half - 0.6, to - 3], [24, to - 0.6], [24 - half + 0.6, to - 3]], { z: z + 0.1, grain: cloth, cast: false }); };
export const sailor = (b: Brush, color: string, line: string, tie: string) => { if (isBack(b)) { b.shape("torso", color, [[17.6, 28], [30.4, 28], [31, 36.4], [17, 36.4]], { z: Z.neck }); b.shape("torso", line, [[17.4, 34], [30.6, 34], [30.8, 35.2], [17.2, 35.2]], { z: Z.neck + 0.1, cast: false }); return; } if (isSide(b)) { b.shape("torso", color, [[18, 28], [28, 28], [27.4, 33.4], [18, 35]], { z: Z.neck }); return; } both(b, "torso", color, [[17.4, 30], [20.4, 28], [24, 34.4], [22, 35.6]], { z: Z.neck }); both(b, "torso", line, [[18.4, 31.4], [19.4, 31], [23, 35], [22.2, 35.4]], { z: Z.neck + 0.1, cast: false }); bow(b, "torso", tie, 24, 35.4, 4, Z.neck + 0.5); };
/** 리본. 크기는 한쪽 날개의 너비다. */
export const bow = (b: Brush, anchor: Anchor, color: string, x: number, y: number, size: number, z: number, tailLength = size * 1.1, knot = color) => {
  for (const k of [-1, 1]) { if (tailLength) b.shape(anchor, color, [[x, y], [x + k * size * 0.8, y + tailLength], [x + k * size * 0.2, y + tailLength * 0.86]], { z: z - 0.1, grain: cloth, lift: -0.1, cast: size > 5 }); b.shape(anchor, color, [[x, y], [x + k * size, y - size * 0.62], [x + k * size * 1.08, y + size * 0.5]], { z, grain: cloth, lift: k < 0 ? 0.1 : -0.05 }); }
  b.shape(anchor, knot, ellipse(x, y, Math.max(1.2, size * 0.24), Math.max(1.2, size * 0.26)), { z: z + 0.1, lift: 0.2 });
};
export const chestBow = (b: Brush, color: string, size = 5, y = 31, knot = color) => { if (!isBack(b)) bow(b, "torso", color, isSide(b) ? 26.4 : 24, y, isSide(b) ? size * 0.5 : size, Z.head + 0.5, size, knot); };
/** 등 뒤 허리의 큰 리본 */
export const backBow = (b: Brush, color: string, size = 8, y = 37) => { if (isBack(b)) bow(b, "torso", color, 24, y, size, Z.cape + 1, size * 1.8); else if (isSide(b)) { b.shape("torso", color, [[20, y], [12, y - 4.6], [11, y + 3]], { z: Z.arm + 0.5, grain: cloth }); b.shape("torso", color, [[20, y], [13, y + 13], [17, y + 14]], { z: Z.arm + 0.4, grain: cloth }); } else both(b, "torso", color, [[20, y], [24 - size * 1.5, y - 4], [24 - size * 1.5, y + 3]], { z: Z.behind + 0.5, grain: cloth }); };
/** 어깨를 덮는 짧은 망토. 끝을 톱니나 물결로 다듬는다. */
export const capelet = (b: Brush, color: string, { to = 36, wide = 4, trim = undefined as string | undefined, points = 0, z = Z.neck as number } = {}) => {
  const [l, r, tl, tr] = isSide(b) ? [16.6 - wide * 0.3, 29 + wide * 0.2, 19.4, 28.4] : [17 - wide, 31 + wide, 19, 29], n = points || 1, edge: Point[] = points ? Array.from({ length: n * 2 + 1 }, (_, i) => [r + ((l - r) * i) / (n * 2), i % 2 ? to + 2 : to - 1.4] as const) : [[r, to - 1.6], [24, to + 1.4], [l, to - 1.6]];
  b.shape("torso", color, [[tl, 28], [tr, 28], ...edge], { z, grain: cloth });
  if (trim) { if (points) for (const [i, [x, y]] of edge.entries()) { if (i % 2) b.shape("torso", trim, ellipse(x, y - 0.4, 1.2, 1.2), { z: z + 0.1 }); } else b.shape("torso", trim, [[r, to - 1.6], [24, to + 1.4], [l, to - 1.6], [l + 0.4, to - 3.6], [24, to - 0.8], [r - 0.4, to - 3.6]], { z: z + 0.1 }); }
};
/** 목을 두르는 주름 깃 */
export const ruff = (b: Brush, color: string, size = 2.2, spread = 8, y = 29.4) => { const side = isSide(b), n = side ? 4 : 6; const at = (i: number) => { const k = i / (n - 1); return ellipse((side ? 24 - spread * 0.55 : 24 - spread) + k * spread * (side ? 1.1 : 2), y + Math.sin(k * Math.PI) * 1.7, size, size * 0.85); }; for (let i = 0; i < n; i++) b.shape("torso", color, at(i), { z: Z.neck + 1 }); for (let i = 0; i < n; i++) b.shape("torso", color, at(i), { z: Z.neck + 1.1, cast: false, lift: i % 2 ? -0.24 : 0.14 }); };
/** 머리 뒤로 솟은 높은 깃 */
export const highCollar = (b: Brush, color: string, lining: string, h = 10, wide = 6) => {
  if (isSide(b)) { b.shape("torso", color, [[20, 31], [14.6 - wide * 0.4, 28 - h], [19, 25 - h * 0.5], [23.4, 30]], { z: Z.neck + 1 }); return; }
  if (isBack(b)) { b.shape("torso", color, [[18, 32], [18 - wide, 28 - h], [24, 26.6 - h * 0.5], [30 + wide, 28 - h], [30, 32]], { z: Z.hat + 1, grain: cloth }); return; }
  both(b, "torso", lining, [[20.6, 31.6], [17.6 - wide, 28.4 - h], [16, 27], [18, 31.4]], { z: Z.behind + 3 }); both(b, "torso", color, [[21, 32.6], [17 - wide, 28.6 - h], [15 - wide, 28 - h], [15, 30]], { z: Z.behind + 2.5 });
  both(b, "torso", color, [[22.4, 32], [19.6, 28], [16.4, 28.6], [17.4, 32]], { z: Z.neck });
};
/** 깃털이나 털을 겹겹이 세운 어깨 */
export const feathered = (b: Brush, color: string, tip: string, n = 6, size = 6) => { const side = isSide(b); for (let i = 0; i < n; i++) { const k = i / (n - 1); if (side) { const x = 18 + k * 9; b.shape("torso", color, [[x - 1.4, 28.6], [x + 1.4, 28.6], [x - 1 + k, 29 + size * 0.95]], { z: Z.neck + 0.5 + (i % 2) * 0.1, fade: { to: tip, from: 29, until: 29 + size } }); } else both(b, "torso", color, [[20 - k * 2.4, 27.6 + k * 1.8], [21.6 - k * 1.6, 30 + k * 2], [17.6 - k * 5.4 - size * 0.3, 32.6 + k * 0.6 + size * 0.5 - k * size * 0.6]], { z: Z.neck + 0.6 - k * 0.1, lift: i % 2 ? 0.14 : -0.05, fade: { to: tip, from: 28, until: 33 + size * 0.4 } }); } };
export const lapels = (b: Brush, color: string, to = 38) => { if (front(b)) both(b, "torso", color, [[20.4, 28.4], [23.6, to], [20.6, 34.6], [18.6, 33], [19.4, 31]], { z: Z.neck + 0.4 }); else if (isSide(b)) b.shape("torso", color, [[24, 28.4], [28, 28.4], [27.4, to - 2], [25.4, 33]], { z: Z.neck + 0.4 }); };
export const cravat = (b: Brush, color: string, gemColor?: string) => { if (isBack(b)) return; const x = isSide(b) ? 27 : 24; for (const [i, y] of [30, 32.4, 35].entries()) b.shape("torso", color, ellipse(x, y, isSide(b) ? 1.8 : 2.2 + i * 0.7, 1.7), { z: Z.neck + 1 - i * 0.1, lift: i % 2 ? -0.08 : 0.1 }); if (gemColor) { b.dot("torso", GOLD, isSide(b) ? 17 : 15, 19, 2, 2, Z.neck + 2); b.dot("torso", gemColor, isSide(b) ? 17 : 15, 19, 1, 1, Z.neck + 2); } };
/** 가슴을 가로지르는 줄 단추 */
export const braids = (b: Brush, color: string, rows = 3, half = 2) => { if (front(b)) for (let i = 0; i < rows; i++) { b.dot("torso", color, 16 - half, 20 + i * 2, half * 2, 1, Z.coat + 2); b.dot("torso", PALE, 15 - half, 20 + i * 2, 1, 1, Z.coat + 2); b.dot("torso", PALE, 16 + half, 20 + i * 2, 1, 1, Z.coat + 2); } };
export const stripes = (b: Brush, color: string, ys: readonly number[], half = 5) => { for (const y of ys) b.dot("torso", color, isSide(b) ? 14 : 16 - half, y, isSide(b) ? 4 : half * 2, 1, Z.coat + 0.8); };
export const strap = (b: Brush, color: string, buckle?: string, down = 39) => { if (isSide(b)) return; const p: Point[] = [[18, 30.4], [20.6, 29], [30.6, down - 1.6], [29, down + 1]]; b.shape("torso", color, front(b) ? p : mirror(p), { z: Z.coat + 3 }); if (buckle && front(b)) b.dot("torso", buckle, 16, 22, 2, 2, Z.coat + 3.1); };
export const belt = (b: Brush, color: string, buckle = GOLD, y = 35) => { b.shape("torso", color, isSide(b) ? [[20, y], [27.6, y], [27.8, y + 2.6], [19.8, y + 2.6]] : [[18.6, y], [29.4, y], [29.6, y + 2.6], [18.4, y + 2.6]], { z: Z.coat + 2.4 }); if (front(b)) { b.dot("torso", buckle, 15, Math.round((y + 0.4) / 1.5), 2, 2, Z.coat + 2.5); b.dot("torso", PALE, 15, Math.round((y + 0.4) / 1.5), 1, 1, Z.coat + 2.5); } };

// ---- 소매 ----
/** 손목으로 갈수록 넓어지는 소매 */
export const bell = (b: Brush, color: string, trim: string, wide = 4, to = 46) => {
  if (isSide(b)) { b.shape("armL", color, [[22, 31], [26, 31], [27.4 + wide * 0.4, to - 1], [21 - wide * 0.4, to]], { z: Z.arm + 0.5, grain: cloth }); b.shape("armL", trim, [[27 + wide * 0.4, to - 3], [27.4 + wide * 0.4, to - 1], [21 - wide * 0.4, to], [21.2 - wide * 0.4, to - 2]], { z: Z.arm + 0.6, cast: false }); return; }
  bothArms(b, color, [[18.4, 30], [14.4, 32], [9.6 - wide, to - 3], [13, to + 0.6], [16.4, to - 2], [19, 36]], Z.arm + 0.5); bothArms(b, trim, [[9.8 - wide, to - 3.8], [9.4 - wide, to - 2.4], [13, to + 0.8], [16.4, to - 1.8], [16.6, to - 3.6], [13, to - 1.4]], Z.arm + 0.7);
};
export const cuffs = (b: Brush, color: string, fluffy = false) => { if (isSide(b)) b.shape("armL", color, fluffy ? ellipse(24.6, 39.6, 3, 2.2) : [[22, 37.4], [27, 37.4], [27.2, 41], [22, 41]], { z: Z.arm + 1, grain: fluffy ? "hair" : "smooth" }); else bothArms(b, color, fluffy ? ellipse(13.2, 39.4, 3.2, 2.4) : [[11.8, 36.6], [16.6, 39], [14.8, 42.4], [9.8, 39.8]], Z.arm + 1); };
export const gloves = (b: Brush, color: string) => { if (isSide(b)) b.shape("armL", color, ellipse(24.8, 41.8, 2.4, 2.4), { z: Z.hand + 1 }); else bothArms(b, color, [[11.4, 38.8], [15.8, 41], [15.4, 44.6], [10.6, 44.4], [9.2, 41.8]], Z.hand + 1); };
/** 어깨에 얹은 둥근 판이나 부푼 소매 */
export const puffs = (b: Brush, color: string, size = 3.8, stripe?: string) => { if (isSide(b)) { b.shape("armL", color, ellipse(24, 32, size * 0.95, size), { z: Z.arm + 1, grain: cloth }); return; } both(b, "armL", color, ellipse(15.8, 32, size, size), { z: Z.arm + 1, grain: cloth }); if (stripe) both(b, "armL", stripe, [[15, 28.6], [16.6, 28.6], [16.4, 35.4], [14.8, 35.4]], { z: Z.arm + 1.1, cast: false }); };

// ---- 머리에 쓰는 것 ----
/** 좌우 한 쌍. 옆모습에서는 dx만큼 옮긴 하나와 뒤쪽 하나를 그린다. */
export const pair = (b: Brush, color: string, points: readonly Point[], paint: Paint = {}, dx = 6) => {
  if (!isSide(b)) { both(b, "head", color, points, paint); return; }
  b.shape("head", color, points.map(([x, y]) => [x + dx, y] as const), paint); b.shape("head", color, points.map(([x, y]) => [x + dx + 6, y + 0.6] as const), { ...paint, z: (paint.z ?? Z.hat) - 1, lift: (paint.lift ?? 0) - 0.3 });
};
/** 머리를 감싸는 두건. 얼굴 둘레가 트여 있다. */
export const cowl = (b: Brush, color: string, { trim = undefined as string | undefined, deep = 30, size = 0, peak = 0 } = {}) => {
  const s = size;
  if (isSide(b)) { b.shape("head", color, [[31, 9 - s], [25, 5.4 - s], [17, 5 - s - peak * 0.4], [11 - s - peak * 0.5, 9 - peak], [10 - s, 18], [12, deep - 2], [19.6, deep], [20.6, 20], [25.4, 12.6]], { grain: cloth, soft: true }); if (trim) b.shape("head", trim, [[31, 9 - s], [25.4, 12.6], [20.6, 20], [19.6, deep], [21.6, deep], [22.4, 20.6], [27, 13.8], [32, 11]], { z: Z.hat + 0.2 }); return; }
  if (isBack(b)) { b.shape("head", color, [[24, 5 - s - peak], [16, 6.6 - s], [11.4 - s, 13], [11 - s, 22], [14, deep], [34, deep], [37 + s, 22], [36.6 + s, 13], [32, 6.6 - s]], { grain: cloth, soft: true }); return; }
  b.shape("head", color, [[24, 5 - s - peak], [16, 6.6 - s], [11.4 - s, 13], [11 - s, 23], [14, deep], [17, deep], [15.6, 21], [17.4, 13.6], [24, 11], [30.6, 13.6], [32.4, 21], [31, deep], [34, deep], [37 + s, 23], [36.6 + s, 13], [32, 6.6 - s]], { grain: cloth });
  if (trim) b.shape("head", trim, [[24, 9.4], [16.6, 12.4], [14.2, 21], [15.6, deep], [17.4, deep], [16.2, 21], [18, 14], [24, 11.4], [30, 14], [31.8, 21], [30.6, deep], [32.4, deep], [33.8, 21], [31.4, 12.4]], { z: Z.hat + 0.2 });
};
/** 동물 옷의 두건. 이마 위로 동물의 얼굴이 온다. */
export const critterHood = (b: Brush, color: string, belly: string, { eyes = INK as string | null, snout = undefined as string | undefined } = {}) => {
  cowl(b, color, { trim: belly, size: 1.6 });
  if (isBack(b) || !eyes) return;
  for (const x of isSide(b) ? [18] : [11, 20]) { b.dot("head", eyes, x, 5, 1, 2, Z.hat + 0.5); b.dot("head", "#ffffff", x, 5, 1, 1, Z.hat + 0.6); }
  if (snout) { const x = isSide(b) ? 28 : 24; b.shape("head", snout, ellipse(x, 10, isSide(b) ? 2.6 : 3.4, 1.9), { z: Z.hat + 0.4 }); b.dot("head", INK, isSide(b) ? 19 : 15, 6, isSide(b) ? 1 : 2, 1, Z.hat + 0.6); }
};
/** 이마를 두르는 띠나 테 */
export const band = (b: Brush, color: string, y = 11, h = 2.4, z: number = Z.hat) => b.shape("head", color, [[13.8, y], [24, y + 1.8], [34.2, y], [34, y + h], [24, y + h + 1.8], [14, y + h]], { z });
/** 정수리를 덮는 모자의 몸통 */
export const dome = (b: Brush, color: string, { top = 4, wide = 0, y = 13, paint = {} as Paint } = {}) => b.shape("head", color, [[12.8 - wide, y], [13 - wide, 9], [17, top + 1.4], [24, top], [31, top + 1.4], [35 + wide, 9], [35.2 + wide, y], [24, y + 1.8]], { grain: cloth, ...paint });
/** 챙이 넓은 모자. crown은 모자 몸통의 꼭대기 모양이다. */
export const wideHat = (b: Brush, color: string, ribbon: string, half: number, crownPoints: readonly Point[], { droop = 0, y = 12.4 } = {}) => {
  const k = isSide(b) ? 0.92 : 1; b.shape("head", color, [[24 - half * k, y + droop], [24 - half * 0.5, y - 1.8], [24 + half * 0.5, y - 1.8], [24 + half * k, y + droop], [24 + half * 0.6, y + 2.6], [24, y + 3.4], [24 - half * 0.6, y + 2.6]], { z: Z.hat }); b.shape("head", color, crownPoints, { z: Z.hat + 0.2, lift: 0.05 });
  b.shape("head", ribbon, [[14.6, y - 3], [24, y - 1.4], [33.4, y - 3], [33.8, y - 0.4], [24, y + 1.4], [14.2, y - 0.4]], { z: Z.hat + 0.3 });
};

// ---- 등 ----
/** 몸 뒤로 늘어진 꼬리. 점을 따라가며 굵기가 변한다. 좌표는 옆모습 기준이고 앞뒤에서는 옆으로 뻗는다. */
export const tailOf = (id: string, colors: readonly [body: string, tip: string], path: readonly (readonly [x: number, y: number, half: number])[], more?: (b: Brush, at: (x: number, y: number) => Point) => void): DrawnPart => backPart(id, (b) => {
  const k = isSide(b) ? 1 : isBack(b) ? 1 : -1, sway = [0, 0.8, 1.6, 0.8, -0.8, 0][b.frame]!, at = (x: number, y: number): Point => (isSide(b) ? [20 - x, y + sway * (x / 14)] : [24 + k * x, y + sway * (x / 14)]), z = isBack(b) ? Z.cape + 0.5 : isSide(b) ? Z.arm + 0.4 : Z.behind;
  const up = path.map(([x, y, h], i) => { const [px, py] = path[Math.max(0, i - 1)]!, [nx, ny] = path[Math.min(path.length - 1, i + 1)]!, d = Math.hypot(nx - px, ny - py) || 1; return [at(x - ((ny - py) / d) * h, y + ((nx - px) / d) * h), at(x + ((ny - py) / d) * h, y - ((nx - px) / d) * h)] as const; });
  b.shape("torso", colors[0], [...up.map((p) => p[0]), ...up.map((p) => p[1]).reverse()], { z, soft: true, grain: "hair", fade: { to: colors[1], from: path[Math.floor(path.length / 2)]![1], until: path.at(-1)![1] } }); more?.(b, at);
}, true);
/** 등에 메는 것. 앞에서는 양옆으로 조금 보이고 옆에서는 등 뒤에 붙는다. */
export const pack = (id: string, draw: (b: Brush, put: (color: string, points: readonly Point[], dz?: number, paint?: Paint) => void) => void): DrawnPart => backPart(id, (b) => {
  const side = isSide(b), base = isBack(b) ? Z.cape + 0.5 : side ? Z.arm + 0.3 : Z.behind;
  draw(b, (color, points, dz = 0, paint) => b.shape("torso", color, side ? points.map(([x, y]) => [14 + (x - 24) * 0.55, y] as const) : points, { z: base + dz, ...paint }));
});
export { both, front, isSide, bothArms, ellipse, mirror, Z };
export type { Brush, DrawnPart, Point };
