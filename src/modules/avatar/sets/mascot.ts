import { beast } from "../beasts";
import { shoes } from "../gear";
import { held, mirrored } from "../held";
import { outfit } from "../outfits";
import { dressed, each, extra } from "../splendor";
import { wings } from "../wings";
import { backBow, bow, chestBow, corset, crescent, cuffs, diamond, ellipse, front, GOLD, heart, INK, isBack, isSide, mirror, pair, puffs, sailor, star, tiers, Z, type Brush, type DrawnPart, type Piece, type Point, type ThemeSet } from "./kit";

// 인형탈 상자: 머리에 통째로 쓰는 탈과 인형옷. 탈은 안경 칸에 쓰므로 그 위에 모자를 겹쳐 쓸 수 있다.
const M = Z.glasses, CREAM = "#fff2dc", BLUSH = "#f08c90";
/** 탈은 맨머리보다 아주 조금만 크다. 솜 머리는 크게 그린 밑그림을 턱에 맞춰 줄이고, 눈과 입처럼 한 점이 중요한 것은 face로 줄이지 않고 찍는다. */
interface HeadBrush extends Brush { face: Brush["dot"] }
const WIDE = 0.73, TALL = 0.8, CHIN = 28.6;
const shrink = (b: Brush, wide: number): HeadBrush => {
  const X = (x: number) => 24 + (x - 24) * wide, Y = (y: number) => CHIN + (y - 31) * TALL;
  // 점은 양 끝을 옮긴다. 가운데에서 바깥으로 반올림해야 좌우가 맞는다.
  const px = (x: number) => 16 + Math.sign(x - 16) * Math.round(Math.abs(x - 16) * wide), py = (y: number) => Math.round(Y(y * 1.5) / 1.5);
  return {
    ...b, face: b.dot,
    shape: (anchor, color, points, paint = {}) => b.shape(anchor, color, paint.raw ? points : points.map(([x, y]) => [X(x), Y(y)] as const), { ...paint, ring: paint.ring && Y(paint.ring * 1.5) / 1.5, fade: paint.fade && { ...paint.fade, from: Y(paint.fade.from), until: Y(paint.fade.until) } }),
    dot: (anchor, color, x, y, w = 1, h = 1, z) => b.dot(anchor, color, px(x), py(y), Math.max(1, px(x + w) - px(x)), Math.max(1, py(y + h) - py(y)), z),
    spark: (anchor, color, x, y, beat) => b.spark(anchor, color, px(x), py(y), beat),
  };
};
const suitHead = (id: string, draw: (b: HeadBrush) => void, wide = WIDE): DrawnPart => ({ id, slot: "glasses", encloses: true, draw: (b) => draw(shrink(b, wide)) });
/** 눈 하나를 그림으로 찍는다. 오른눈은 뒤집는다. */
const eyes = (b: HeadBrush, rows: readonly string[], colors: Readonly<Record<string, string>>, x: number, y: number) => {
  for (const flip of [false, true]) rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== " ") b.face("head", colors[c]!, flip ? 31 - x - i : x + i, y + j, 1, 1, M + 3); }));
};
const sideEye = (b: HeadBrush, rows: readonly string[], colors: Readonly<Record<string, string>>, x: number, y: number) => rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== " ") b.face("head", colors[c]!, x + i, y + j, 1, 1, M + 3); }));

/** 솜을 채운 둥근 머리. 옆모습은 앞뒤로 조금 짧다. */
const skull = (b: Brush, color: string, { w = 14.6, top = 4.6, bottom = 31, z = M as number } = {}) => {
  const k = isSide(b) ? 0.94 : 1, x = w * k;
  b.shape("head", color, [[24, top], [24 + x * 0.62, top + 1.8], [24 + x * 0.94, top + 8], [24 + x, top + 15], [24 + x * 0.8, bottom - 3.6], [24 + x * 0.4, bottom], [24 - x * 0.4, bottom], [24 - x * 0.8, bottom - 3.6], [24 - x, top + 15], [24 - x * 0.94, top + 8], [24 - x * 0.62, top + 1.8]], { z, soft: true, lift: 0.06 });
  // 등에서 보면 박음질한 선이 있다.
  if (isBack(b)) for (let y = 7; y < 18; y += 2) b.dot("head", INK, 16, y, 1, 1, z + 0.4);
};
/** 앞모습에만 찍는 점들 */
const paint = (b: HeadBrush, color: string, spots: readonly (readonly [x: number, y: number, w: number, h: number])[], z = M + 3) => { if (front(b)) for (const [x, y, w, h] of spots) b.face("head", color, x, y, w, h, z); };
/** 단추처럼 반짝이는 눈 */
const buttons = (b: HeadBrush, side = 19) => { if (isBack(b)) return; for (const x of isSide(b) ? [side] : [11, 19]) { b.face("head", INK, x, 12, 2, 3, M + 3); b.face("head", "#7c86ac", x, 12, 1, 1, M + 3.1); } };
const cheeks = (b: HeadBrush, color = BLUSH, y = 16) => { if (!isBack(b)) for (const x of isSide(b) ? [18] : [10, 20]) b.face("head", color, x, y, 2, 1, M + 2.8); };
/** 도톰한 주둥이와 코, 웃는 입 */
const LIP = "#5c3438";
const smile = (b: HeadBrush, y = 16) => { if (isSide(b)) b.face("head", LIP, 22, y + 1, 2, 1, M + 3); else paint(b, LIP, [[14, y, 1, 1], [15, y + 1, 2, 1], [17, y, 1, 1]]); };
const muzzle = (b: HeadBrush, color: string, nose: string) => {
  if (isBack(b)) return;
  if (isSide(b)) { b.shape("head", color, ellipse(37, 25, 5, 4), { z: M + 1.5, lift: 0.1 }); b.face("head", nose, 24, 14, 2, 1, M + 3); }
  else { paint(b, color, [[14, 14, 4, 1], [13, 15, 6, 3]], M + 1.5); paint(b, nose, [[15, 14, 2, 1], [15, 15, 2, 1]]); }
  smile(b);
};
/** 귀. 앞뒤에서는 한 쌍, 옆에서는 하나와 뒤쪽 하나다. */
const ears = (b: Brush, color: string, inner: string | null, p: readonly Point[], q: readonly Point[] = [], always = false) => { const over = always || isSide(b); pair(b, color, p, { z: M + (over ? 1 : -0.5), soft: true }, 1); if (inner && !isBack(b)) pair(b, inner, q, { z: M + (over ? 1.1 : -0.4), cast: false }, 1); };
const ROUND = ellipse(12.6, 7.4, 5.4, 5.2), ROUND_IN = ellipse(12.8, 7.8, 3, 3);
const CAT: Point[] = [[10, 14], [8.6, -1], [20, 6]], CAT_IN: Point[] = [[12, 9], [11, 3], [16.6, 6]];
const FLOP: Point[] = [[15, 6], [9, 6.6], [5, 13], [4.6, 22], [8, 25.4], [11.6, 21], [12.6, 13]];

interface Animal { fur: string; ear?: string; inner?: string; ears?: "round" | "cat" | "flop" | "long"; snout?: string; nose?: string; /** 단추 눈 대신 그릴 눈 */ eyes?(b: HeadBrush): void; more?(b: HeadBrush): void }
const animal = (id: string, a: Animal) => suitHead(id, (b) => {
  const { fur, ear = fur, inner = "#f4b4b4" } = a;
  if (a.ears === "round") ears(b, ear, inner, ROUND, ROUND_IN);
  if (a.ears === "cat") ears(b, ear, inner, CAT, CAT_IN);
  if (a.ears === "flop") ears(b, ear, null, FLOP, [], true);
  if (a.ears === "long") ears(b, ear, inner, [[14, 9], [10.6, -2], [11, -12], [14.6, -16], [18.6, -12], [20.4, 6]], [[15, 4], [13, -4], [13.4, -10], [15, -12], [17, -9], [17.6, 3]]);
  skull(b, fur); if (a.eyes) a.eyes(b); else buttons(b); if (a.snout) muzzle(b, a.snout, a.nose ?? INK); cheeks(b); a.more?.(b);
});

// ---- 루돌프 ----
// 모자를 쓰면 귀와 뿔이 모자 속으로 접히고, 뿔 끝 몇 가닥만 천을 뚫고 나온다(folds).
const FUR = "#b8804a", HORN = "#c09a68", SNOW = "#fffaf2";
const TINES: readonly Point[][] = [[[31, 8], [33, 3], [32.4, -2], [34.4, -2], [35.4, 2], [38, -1.4], [39.6, -0.4], [36.6, 4.6], [40, 4], [40.4, 5.8], [35, 8.6]], [[16.6, 9], [13.6, 5], [12.6, 0.6], [14.4, 0.4], [16, 4], [17.6, 2], [19, 3], [18.4, 8]]];
const antlers = (b: HeadBrush) => (b.folded ? TINES.forEach((p) => b.shape("head", HORN, isBack(b) ? mirror(p) : p, { z: Z.hat + 3, raw: true })) : pair(b, HORN, [[17.6, 8], [15, 1.6], [8.6, -0.4], [3.6, -5.6], [3.4, -9], [6, -9], [7.6, -5.4], [11.6, -3.4], [10.4, -13], [12.4, -15], [14.6, -13], [15, -5], [16.4, -11], [19, -11.4], [19.2, -4], [21, 7.4]], { z: M - 0.6, soft: true }));
const reindeer = (b: HeadBrush) => {
  antlers(b); if (!b.folded) ears(b, FUR, SNOW, [[13, 12], [5, 5], [1, 5.6], [1.6, 11], [5, 16], [11, 17]], [[10.6, 12.6], [5, 7.4], [3.4, 8], [4, 11], [7, 14]]); skull(b, FUR);
  if (isBack(b)) return;
  const s = isSide(b);
  b.shape("head", SNOW, s ? [[27, 21], [36, 20], [39.4, 24], [36, 29.6], [27, 30.6], [21, 27], [22, 22]] : [[9.6, 19], [19, 23], [24, 21.6], [29, 23], [38.4, 19], [37, 25.4], [31, 30.8], [17, 30.8], [11, 25.4]], { z: M + 1, soft: true, cast: false, lift: 0.55 });
  for (const x of s ? [31] : [15.6, 32.4]) b.shape("head", SNOW, ellipse(x, 18.4, 5.4, 7), { z: M + 1.1, cast: false, lift: 0.55 });
};
const redNose = (b: HeadBrush) => {
  if (isBack(b)) return; const s = isSide(b), z = M + 3;
  if (s) { b.shape("head", "#f03838", ellipse(40, 23, 3.6, 3), { z, lift: 0.12 }); b.spark("head", "#ffc8c0", 26, 15, 0); b.face("head", LIP, 20, 17, 3, 1, z); return; }
  paint(b, "#f03838", [[14, 14, 4, 2], [15, 13, 2, 1]]); paint(b, "#b02434", [[15, 16, 2, 1], [17, 15, 1, 1]], z + 0.1); paint(b, "#ff9c8c", [[14, 14, 1, 1]], z + 0.1); b.spark("head", "#ffd8d0", 15, 14, 0);
  paint(b, LIP, [[11, 16, 1, 1], [12, 17, 8, 1], [20, 16, 1, 1]]);
};
/** 크고 둥근 갈색 눈 */
const doeEyes = (b: HeadBrush) => { if (isBack(b)) return; const rows = [" kk ", "kwbk", "kbbk", " kk "], c = { k: "#38221c", b: "#a86c38", w: "#ffffff" }; if (isSide(b)) sideEye(b, rows, c, 18, 10); else eyes(b, rows, c, 9, 10); };
const foldingHead = (id: string, draw: (b: HeadBrush) => void): DrawnPart => ({ ...suitHead(id, draw), folds: true });
export const reindeerHead = foldingHead("glasses.reindeer-head", (b) => { reindeer(b); doeEyes(b); redNose(b); });
export const coolReindeer = foldingHead("glasses.cool-reindeer-head", (b) => {
  reindeer(b); redNose(b); if (isBack(b)) return; const s = isSide(b), z = M + 4, dot = (color: string, x: number, y: number, w: number, h: number) => b.face("head", color, x, y, w, h, z);
  dot(INK, s ? 14 : 9, 11, s ? 9 : 14, 1); for (const x of s ? [18] : [10, 17]) { dot(INK, x, 12, 5, 2); dot(INK, x + 1, 14, 3, 1); dot("#a8b8e0", x + 1, 12, 1, 1); dot("#5c6c9c", x + 2, 12, 1, 1); dot("#5c6c9c", x + 3, 13, 1, 1); }
});

// ---- 마법소녀 ----
type Iris = readonly [deep: string, mid: string, light: string];
/** 펠트로 만든 큰 머리카락. 앞머리가 뾰족뾰족 내려오고 옆머리 끝이 삐친다. */
const feltHair = (b: HeadBrush, color: string, long = 31) => {
  const s = isSide(b), hair = { grain: "hair" as const };
  if (isBack(b)) { b.shape("head", color, [[24, 2.6], [15, 4.4], [9, 11], [8, 20], [5, 26], [10, 25], [7.6, long + 1], [14, long - 2], [15, long + 3], [20, long - 1], [24, long + 4], [28, long - 1], [33, long + 3], [34, long - 2], [40.4, long + 1], [38, 25], [43, 26], [40, 20], [39, 11], [33, 4.4]], { z: M + 1, ...hair }); return; }
  if (s) {
    b.shape("head", color, [[26, 2.6], [16, 4], [9.6, 10], [8.4, 20], [4.6, 27], [10, 26], [9, long + 2], [15, long - 1], [18, long + 3], [22, 24], [24, 17], [27, 20], [30, 15.6], [33.6, 18.6], [38, 15], [36, 8], [32, 4]], { z: M + 2, ...hair }); return;
  }
  b.shape("head", color, [[12, 8], [8.4, 18], [4, 25.6], [9.4, 25], [7, long], [12.6, long - 3], [14, long + 2], [15.6, 24], [14.4, 14], [33.6, 14], [32.4, 24], [34, long + 2], [35.4, long - 3], [41, long], [38.6, 25], [44, 25.6], [39.6, 18], [36, 8]], { z: M + 1.6, ...hair });
  b.shape("head", color, [[24, 2.4], [15, 4], [9.6, 10], [9.6, 18], [12.6, 18.6], [15.4, 14], [18, 17], [21, 13.6], [24, 17.4], [27, 13.6], [30, 17], [32.6, 14], [35.4, 18.6], [38.4, 18], [38.4, 10], [33, 4]], { z: M + 2, ring: 5.4, cast: false, ...hair });
};
const SKIN = "#ffe2c4";
const magical = (id: string, hair: string, iris: Iris, back: ((b: HeadBrush) => void) | null, top: (b: HeadBrush) => void) => suitHead(id, (b) => { back?.(b); skull(b, SKIN, { w: 13.4 }); feltHair(b, hair); gentleFace(b, iris); top(b); });
const PINK = "#f47cb0", STRAND = "#cc4c8c", VIOLET = "#9c34cc";
/** 크고 또렷한 눈에, 이를 드러내지 않고 작게 벌린 입 */
const gentleFace = (b: HeadBrush, [d, m, l]: Iris) => {
  if (isBack(b)) return;
  const s = isSide(b), c = { k: INK, w: "#ffffff", d, m, l };
  // 얼굴은 그늘 없이 고르게 칠하고 턱 끝만 살짝 어둡게 한다.
  for (const [x, y, w, h, tone] of s ? [[16, 11, 7, 7, "#fbd8b4"], [17, 18, 5, 1, "#eebc94"]] as const : [[10, 11, 12, 7, "#fbd8b4"], [12, 18, 8, 1, "#eebc94"]] as const) b.face("head", tone, x, y, w, h, M + 0.5);
  if (s) sideEye(b, ["kkk", "wdw", "wkm", "wml", " kk"], c, 19, 11); else eyes(b, ["kkk ", "kdwk", "wdkm", "wmlm", " kk "], c, 10, 11);
  b.face("head", "#d83c5c", s ? 21 : 15, 16, s ? 1 : 2, 1, M + 3); b.face("head", "#f88c9c", s ? 21 : 15, 17, s ? 1 : 2, 1, M + 3);
  for (const x of s ? [18] : [10, 20]) b.face("head", "#ffb0a8", x, 16, 2, 1, M + 2.9);
};
/** 결이 곧고 매끈한 머리. 앞머리 끝이 뾰족하게 갈라지고 가운데 가닥이 가장 길다. */
const sleekHair = (b: HeadBrush) => {
  const s = isSide(b), z = M + 2, lock = { z, cast: false };
  if (isBack(b)) { b.shape("head", PINK, [[24, 2.6], [15, 4.4], [9, 11], [8, 20], [4.6, 25], [9.6, 24.6], [6, 31], [12, 29.6], [14, 34], [19, 30.6], [24, 35], [29, 30.6], [34, 34], [36, 29.6], [42, 31], [38.4, 24.6], [43.4, 25], [40, 20], [39, 11], [33, 4.4]], { z: M + 1 }); for (const x of [10, 13, 18, 21]) b.dot("head", STRAND, x, 8, 1, 11, M + 1.1); return; }
  if (s) { b.shape("head", PINK, [[26, 2.6], [16, 4], [9.6, 10], [8.4, 19], [4.6, 25], [9.6, 24.4], [7, 31], [13, 29.4], [16, 34], [20, 28], [22, 16], [25, 18], [28, 14.6], [31.6, 18.4], [34, 14.4], [38, 15.6], [37, 8], [32, 4]], { z }); for (const [x, y, h] of [[8, 8, 9], [11, 5, 14]] as const) b.dot("head", STRAND, x, y, 1, h, z + 0.1); return; }
  pair(b, PINK, [[13, 7], [9, 16], [4.6, 21], [8.8, 21], [4, 28], [9, 27], [8.6, 32], [11, 30], [14.4, 34.6], [13.6, 26], [13.4, 14]], { z: M + 1.6 });
  b.shape("head", PINK, [[24, 2.4], [15, 4], [9.6, 10], [9, 17], [13.4, 19], [15, 14.6], [18, 17.4], [20, 14.6], [24, 20], [28, 14.6], [30, 17.4], [33, 14.6], [34.6, 19], [39, 17], [38.4, 10], [33, 4]], { ...lock, cast: true });
  for (const [x, y, h] of [[13, 6, 3], [18, 6, 3], [9, 7, 4], [22, 7, 4]] as const) b.dot("head", STRAND, x, y, 1, h, z + 0.1);
  for (const [x, w] of [[11, 2], [15, 2], [19, 1]] as const) b.dot("head", "#ffc0dc", x, 5, w, 1, z + 0.1);
};
export const pinkMagical = suitHead("glasses.pink-magical-head", (b) => {
  const s = isSide(b), x = s ? 20 : 24, w = s ? 0.62 : 1, z = M + 4;
  for (const y of [10, 17.6]) pair(b, VIOLET, [[12, y], [2, y - 1], [6, y + 4], [12, y + 6]], { z: M - 0.6 });
  skull(b, SKIN, { w: 13.4 }); sleekHair(b); gentleFace(b, ["#147048", "#2cb478", "#8cf0b4"]);
  for (const f of [-1, 1]) b.shape("head", VIOLET, ([[1, 0.6], [6, -3], [13, -5.6], [17.6, -3], [18, 3], [14.6, 7], [7, 4.6], [1, 3.6]] as const).map(([dx, y]) => [x + dx * f * w, y] as const), { z, soft: true });
  b.shape("head", "#b050dc", [[x - 3, -2.6], [x + 3, -2.6], [x + 3.4, 4.6], [x - 3.4, 4.6]], { z: z + 0.3, soft: true });
  if (!s) for (const [dx, y, len] of [[-7, 0, 3], [-6, 1, 2], [4, 0, 3], [4, 1, 2]] as const) b.dot("head", "#6c2098", 16 + dx, y, len, 1, z + 0.1);
});
export const moonMagical = magical("glasses.moon-magical-head", "#5c8ce0", ["#8c5414", "#e8a838", "#fff0a0"], (b) => {
  const s = isSide(b); for (const flip of s ? [false] : [false, true]) { const p: Point[] = [[11, 7], [3, 5], [-4, 12], [-7, 26], [-5, 40], [-1, 47], [1, 38], [5, 44], [6, 30], [8, 18], [13, 14]], q = s ? p.map(([x, y]) => [x + 4, y] as const) : p; b.shape("head", "#5c8ce0", flip ? mirror(q) : q, { z: isBack(b) ? M + 0.5 : M - 1, soft: true, grain: "hair", fade: { to: "#b8a0f0", from: 20, until: 46 } }); }
}, (b) => { pair(b, GOLD, ellipse(9.6, 9, 3.4, 3.4), { z: M + 4 }, 4); if (!isBack(b)) b.shape("head", "#ffe08c", crescent(isSide(b) ? 31 : 24, 5.4, 4.6), { z: M + 4, lift: 0.2 }); });
export const sunMagical = magical("glasses.sun-magical-head", "#f0c04c", ["#8c1c3c", "#e04c64", "#ffb4b0"], null, (b) => { pair(b, "#f0c04c", ellipse(12, 3, 6, 5.6), { z: M + 3.5, grain: "hair" }); pair(b, "#e8486c", heart(12, 8, 3.8), { z: M + 4 }); if (!isBack(b)) { const x = isSide(b) ? 32 : 24; b.shape("head", GOLD, [[x - 7, 8], [x, 10], [x + 7, 8], [x + 6, 5], [x + 3, 7], [x, 1.6], [x - 3, 7], [x - 6, 5]], { z: M + 4 }); b.shape("head", "#e8486c", ellipse(x, 6.6, 1.5, 1.7), { z: M + 4.1, cast: false }); } });

// ---- 동물 탈 ----
const beak = (b: HeadBrush, color: string, dark: string, long = 0) => { if (isSide(b)) { b.shape("head", color, [[34, 19], [44 + long, 22.6], [34, 25]], { z: M + 3 }); b.shape("head", dark, [[34, 23.4], [41 + long, 23.4], [34, 27]], { z: M + 2.9 }); return; } paint(b, color, [[15, 14, 2, 1], [14, 15, 4, 1]]); paint(b, dark, [[15, 16, 2, 1]]); };
export const HEADS: readonly Piece[] = [
  [animal("glasses.bear-head", { fur: "#b07c4c", ears: "round", inner: "#f0c890", snout: "#f0d8ac", nose: "#4c2c28", more: (b) => { if (!isBack(b)) bow(b, "head", "#d8485c", isSide(b) ? 15 : 34, 5, 5, M + 4, 0); } }), "리본 곰 탈", "uncommon"],
  [animal("glasses.rabbit-head", { fur: "#fbf2ee", ears: "long", inner: "#f8a8b4", snout: "#ffffff", nose: "#f07c90", more: (b) => { paint(b, "#ffffff", [[15, 18, 2, 1]]); } }), "하얀 토끼 탈", "rare"],
  [animal("glasses.calico-head", { fur: "#fff4e4", ears: "cat", snout: "#ffffff", nose: "#f0889c", more: (b) => { b.shape("head", "#e8944c", isSide(b) ? [[14, 7], [24, 5], [25, 13], [16, 17]] : [[11, 9], [19, 5.6], [20, 12], [13, 17]], { z: M + 0.5, soft: true, cast: false }); if (!isSide(b)) b.shape("head", "#4c3c48", [[28, 5.4], [36, 8], [37, 15], [31, 12]], { z: M + 0.5, soft: true, cast: false }); paint(b, INK, [[8, 14, 2, 1], [8, 16, 2, 1], [22, 14, 2, 1], [22, 16, 2, 1]]); } }), "삼색 고양이 탈", "rare"],
  [animal("glasses.panda-head", { fur: "#fdfaf4", ear: "#2c2c3c", ears: "round", inner: "#4c4c60", snout: "#ffffff", nose: "#2c2c3c", eyes: (b) => { if (isSide(b)) { b.face("head", "#2c2c3c", 18, 12, 3, 4, M + 3); b.face("head", "#ffffff", 20, 13, 1, 1, M + 3.1); return; } paint(b, "#2c2c3c", [[10, 12, 3, 3], [9, 13, 3, 3], [19, 12, 3, 3], [20, 13, 3, 3]]); paint(b, "#ffffff", [[11, 13, 1, 1], [20, 13, 1, 1]], M + 3.1); } }), "졸린 판다 탈", "uncommon"],
  [animal("glasses.shiba-head", { fur: "#e09c50", ears: "cat", inner: "#ffe4c4", more: (b) => { if (isBack(b)) return; const s = isSide(b); b.shape("head", CREAM, s ? [[27, 21], [36, 20], [39, 24], [35, 30], [25, 29]] : [[11, 20], [18, 21.6], [24, 18.6], [30, 21.6], [37, 20], [35, 28], [29, 31], [19, 31], [13, 28]], { z: M + 1, soft: true, cast: false }); if (!s) { paint(b, CREAM, [[11, 10, 1, 1], [20, 10, 1, 1]]); paint(b, "#f07c8c", [[15, 18, 2, 1]], M + 3.1); } muzzle(b, "#fffaf0", INK); } }), "혀 내민 시바 탈", "rare"],
  [animal("glasses.fox-head", { fur: "#e8743c", ear: "#e8743c", ears: "cat", inner: "#3c2834", eyes: (b) => { const c = { k: INK }, rows = [" k ", "k k"]; if (isSide(b)) sideEye(b, rows, c, 19, 12); else if (!isBack(b)) eyes(b, rows, c, 10, 12); }, more: (b) => { if (isBack(b)) return; const s = isSide(b); b.shape("head", "#fff6ec", s ? [[26, 22], [38, 21], [42, 24.4], [34, 30], [25, 29]] : [[9.6, 21], [18, 22.6], [24, 27], [30, 22.6], [38.4, 21], [33, 28], [24, 32], [15, 28]], { z: M + 1, cast: false }); if (s) b.shape("head", INK, ellipse(41, 24.4, 2, 1.7), { z: M + 3 }); else paint(b, INK, [[15, 15, 2, 1]]); smile(b); } }), "눈웃음 여우 탈", "rare"],
  [animal("glasses.tiger-head", { fur: "#f0a03c", ears: "round", inner: "#fff0d8", snout: "#fff8ec", nose: "#d8586c", more: (b) => { const z = M + 1, c = "#3c2830"; if (isSide(b)) { for (const x of [13, 18, 23]) b.shape("head", c, [[x, 6], [x + 2.4, 5], [x + 3, 13], [x + 1.4, 14]], { z, cast: false }); return; } b.shape("head", c, [[22, 5], [26, 5], [25, 12], [23, 12]], { z, cast: false }); for (const f of [false, true]) for (const p of [[[15, 7], [18, 5.4], [20, 12]], [[9.6, 17], [14, 18.6], [9.8, 20]], [[10, 23], [14, 23.6], [11, 26]]] as Point[][]) b.shape("head", c, f ? mirror(p) : p, { z, cast: false }); } }), "어흥 호랑이 탈", "rare"],
  [animal("glasses.pig-head", { fur: "#f8b0b8", inner: "#e87c90", more: (b) => { pair(b, "#f090a0", [[11, 12], [7, 3], [19, 5.4], [15, 10]], { z: M + 1 }); if (isSide(b)) { b.shape("head", "#f07c94", ellipse(38, 23.6, 3.6, 4), { z: M + 2, lift: 0.12 }); b.face("head", "#9c3c58", 25, 14, 1, 1, M + 3); } else { paint(b, "#ec7890", [[14, 13, 4, 1], [13, 14, 6, 2], [14, 16, 4, 1]], M + 2); paint(b, "#ffa8b8", [[14, 13, 3, 1]], M + 2.1); paint(b, "#9c3c58", [[14, 14, 1, 2], [17, 14, 1, 2], [15, 17, 2, 1]]); } } }), "통통한 돼지 탈", "uncommon"],
  [suitHead("glasses.toad-head", (b) => { pair(b, "#5cb060", ellipse(14.6, 6.4, 6.4, 6), { z: M - 0.3 }); skull(b, "#5cb060", { w: 16, top: 7 }); if (isBack(b)) return; const s = isSide(b); for (const x of s ? [31] : [14.6, 33.4]) { b.shape("head", "#fffbe8", ellipse(x - (s ? 4.6 : 0), 6.4, 4.2, 4), { z: M + 2 }); } for (const x of s ? [17] : [9, 21]) { b.dot("head", INK, x, 3, 2, 3, M + 3); b.dot("head", "#ffffff", x, 3, 1, 1, M + 3.1); } b.shape("head", "#e8f0b0", s ? [[24, 24], [38, 21], [36, 29], [26, 31]] : [[11, 22], [24, 25], [37, 22], [33, 29], [24, 31], [15, 29]], { z: M + 1, cast: false }); b.dot("head", "#2c5c3c", s ? 18 : 9, 15, s ? 7 : 14, 1, M + 3); if (!s) for (const x of [8, 23]) b.dot("head", "#2c5c3c", x, 14, 1, 1, M + 3); cheeks(b, "#f0907c", 13); }), "왕눈이 개구리 탈", "uncommon"],
  [animal("glasses.penguin-head", { fur: "#38487c", more: (b) => { if (isBack(b)) return; const s = isSide(b); b.shape("head", "#fbf4e8", s ? [[27, 10], [37, 13], [38, 24], [32, 30], [24, 28], [24, 16]] : [[17, 9], [24, 13], [31, 9], [37, 16], [35, 26], [24, 31], [13, 26], [11, 16]], { z: M + 1, soft: true, cast: false }); beak(b, "#f8b040", "#d87c30", -3); } }), "아기 펭귄 탈", "uncommon"],
  [animal("glasses.chick-head", { fur: "#fbd850", more: (b) => { for (const [x, y] of [[20, -3], [24, -6], [28, -3]] as const) b.shape("head", "#fbd850", [[22, 7], [x - 1.6, y + 2], [x, y], [x + 1.6, y + 2], [26, 7]], { z: M - 0.2 }); beak(b, "#f08c3c", "#c85c2c", -2); } }), "삐약 병아리 탈", "uncommon"],
  [animal("glasses.koala-head", { fur: "#a0a8bc", more: (b) => { pair(b, "#a0a8bc", ellipse(8.6, 11, 7, 7), { z: M - 0.5, grain: "hair" }); if (!isBack(b)) pair(b, "#f4dce0", ellipse(8.4, 11.4, 4, 4.2), { z: M - 0.4, cast: false }); if (isBack(b)) return; if (isSide(b)) b.shape("head", "#343448", ellipse(38, 21.4, 2.6, 4.6), { z: M + 3, lift: 0.14 }); else { paint(b, "#343448", [[14, 13, 4, 3], [15, 12, 2, 1]]); paint(b, "#7c86a0", [[15, 12, 1, 2]], M + 3.1); } smile(b); } }), "느긋한 코알라 탈", "uncommon"],
  [animal("glasses.lion-head", { fur: "#f0bc60", ears: "round", inner: "#fff0d0", snout: "#fff6e4", nose: "#7c4434", more: (b) => { const s = isSide(b); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, cx = s ? 20 : 24, x = cx + Math.cos(a) * 16.4, y = 17.6 + Math.sin(a) * 14.4; if (s && Math.cos(a) > 0.55) continue; b.shape("head", i % 2 ? "#a8542c" : "#c46c34", [[cx + Math.cos(a - 0.26) * 13, 17.6 + Math.sin(a - 0.26) * 12], [x + Math.cos(a) * 3, y + Math.sin(a) * 3], [cx + Math.cos(a + 0.26) * 13, 17.6 + Math.sin(a + 0.26) * 12]], { z: isBack(b) ? M + 1 : M - 0.7, grain: "hair" }); } if (isBack(b)) b.shape("head", "#b86030", ellipse(24, 17.6, 13, 12), { z: M + 1.1, grain: "hair" }); } }), "갈기 두른 사자 탈", "epic"],
  [suitHead("glasses.horse-head", (b) => {
    const c = "#9c6844", s = isSide(b), mane = "#3c2830"; pair(b, c, [[15, 9], [13, -3], [21, 5]], { z: M - 0.4 });
    if (s) { b.shape("head", c, [[17, 3], [27, 3], [36, 10], [50, 20], [52, 27], [46, 31], [34, 27], [30, 32], [15, 32], [13, 14]], { z: M, soft: true }); b.shape("head", "#f0d4b8", [[44, 17], [51, 21], [52, 27], [46, 31], [41, 28]], { z: M + 1, cast: false }); b.dot("head", INK, 32, 14, 1, 2, M + 3); b.dot("head", INK, 27, 19, 7, 1, M + 3); b.dot("head", "#ffffff", 28, 18, 5, 1, M + 3); b.face("head", INK, 19, 11, 2, 2, M + 3); b.shape("head", mane, [[27, -2], [18, 0], [10, 8], [7, 20], [9, 34], [15, 28], [15, 14], [20, 6]], { z: M + 2, grain: "hair" }); return; }
    b.shape("head", c, [[16, 5], [32, 5], [35, 14], [33, 24], [32.6, 36], [28, 40], [20, 40], [15.4, 36], [15, 24], [13, 14]], { z: M, soft: true }); if (isBack(b)) { b.shape("head", mane, [[20, 0], [28, 0], [30, 14], [28, 36], [24, 41], [20, 36], [18, 14]], { z: M + 1, grain: "hair" }); return; }
    b.shape("head", "#f0d4b8", ellipse(24, 34, 9, 6.4), { z: M + 1 }); b.shape("head", "#fff4e4", [[22.6, 9], [25.4, 9], [26.4, 27], [21.6, 27]], { z: M + 0.9, cast: false }); paint(b, INK, [[13, 18, 1, 1], [18, 18, 1, 1], [13, 20, 6, 1]]); paint(b, "#ffffff", [[14, 20, 1, 1], [16, 20, 1, 1], [18, 20, 1, 1]], M + 3.1);
    paint(b, "#ffffff", [[10, 10, 3, 3], [19, 10, 3, 3]]); paint(b, INK, [[11, 11, 2, 2], [19, 11, 2, 2]], M + 3.1); b.shape("head", mane, [[19, 6], [21, -3], [27, -4], [30, 5], [27, 14], [24, 9], [21, 13]], { z: M + 2, grain: "hair" });
  }, 0.86), "얼빠진 말 탈", "epic"],
  [suitHead("glasses.pigeon-head", (b) => { const s = isSide(b); skull(b, "#8c98b8", { w: 13, top: 5 }); b.shape("head", "#4c9c84", s ? [[14, 25], [32, 25], [33, 33], [13, 33]] : [[12.6, 25], [24, 27], [35.4, 25], [36, 32], [24, 35], [12, 32]], { z: M + 1, fade: { to: "#9c5cb0", from: 27, until: 34 } }); if (isBack(b)) return; for (const x of s ? [18] : [9, 20]) { b.face("head", "#f0843c", x, 11, 3, 3, M + 3); b.face("head", INK, x + 1, 12, 1, 1, M + 3.2); } beak(b, "#4c4c60", "#343448", 1); if (s) b.shape("head", "#fff8f0", ellipse(35, 19.4, 2.6, 1.8), { z: M + 3.2 }); else paint(b, "#fff8f0", [[14, 13, 4, 1]], M + 3.2); }), "멍한 비둘기 탈", "rare"],
  [suitHead("glasses.snowman-head", (b) => { const s = isSide(b); skull(b, "#f6f3ec", { w: 15 }); b.shape("head", "#d0404c", [[10, 28.4], [24, 31], [38, 28.4], [38, 33], [24, 35.4], [10, 33]], { z: M + 1 }); if (isBack(b)) return; b.shape("head", "#d0404c", [[31, 31], [37, 30], [38, 42], [32, 43]], { z: M + 1.2 }); b.shape("head", "#fff0e0", [[31.6, 38], [37.6, 37.4], [37.8, 39.4], [31.8, 40]], { z: M + 1.3, cast: false }); buttons(b); cheeks(b, "#f8b0b8", 15); if (s) b.shape("head", "#f08838", [[36, 17], [48, 21.6], [36, 23]], { z: M + 3 }); else { paint(b, "#f08838", [[15, 14, 3, 1], [17, 15, 3, 1]]); paint(b, "#ffb868", [[15, 13, 2, 1]]); paint(b, "#2c2c40", [[12, 16, 1, 1], [14, 17, 1, 1], [16, 17, 1, 1], [18, 17, 1, 1]]); } }), "당근 코 눈사람 탈", "rare"],
  [animal("glasses.duck-head", { fur: "#fffaf0", more: (b) => { if (isBack(b)) return; if (isSide(b)) { b.shape("head", "#f8a83c", [[33, 19], [46, 20.4], [47, 23.4], [33, 25]], { z: M + 3, soft: true }); b.shape("head", "#d87c2c", [[33, 24], [44, 24], [42, 27.6], [33, 28]], { z: M + 2.9 }); } else { paint(b, "#f8a83c", [[13, 14, 6, 1], [12, 15, 8, 1]]); paint(b, "#ffcc74", [[14, 14, 3, 1]], M + 3.1); paint(b, "#c86c24", [[13, 16, 6, 1]]); } b.shape("head", "#58a4dc", [[17, 6], [24, 3], [31, 6], [30, 9], [24, 7.4], [18, 9]], { z: M + 3 }); } }), "꽥꽥 오리 탈", "uncommon"],
];

// ---- 인형옷 ----
/** 배가 볼록한 인형옷. 손과 발도 솜으로 두툼하다. */
const plush = (id: string, fur: string, belly: string, more?: (b: Brush) => void) => outfit(id, {
  top: fur, pants: fur, hem: 42, flare: 2, dye: { main: fur, sub: belly },
  extra(b) {
    const s = isSide(b); for (const [leg, x] of s ? ([["legR", 22], ["legL", 25]] as const) : ([["legL", 18.4], ["legR", 29.6]] as const)) b.shape(leg, fur, [[x - 4.4, 40], [x + 4.4, 40], [x + 5, 50], [x + 4, 55], [x - 4, 55], [x - 5, 50]], { z: Z.coat - 0.5, soft: true });
    b.shape("torso", fur, ellipse(24, 37.6, s ? 7.6 : 10.4, 9.4), { z: Z.coat + 0.5, lift: 0.05 }); if (!isBack(b)) b.shape("torso", belly, ellipse(s ? 28 : 24, 38.4, s ? 4 : 6.8, 6.8), { z: Z.coat + 0.6, cast: false, lift: 0.08 });
    if (s) b.shape("armL", fur, [[21, 30], [27, 30], [28.6, 40], [27, 45], [22, 45], [20.6, 40]], { z: Z.hand + 0.5, soft: true }); else for (const f of [false, true]) { const p: Point[] = [[19, 29.4], [13, 32], [8, 38], [7, 43], [11, 46.4], [15.6, 43], [19, 36]]; b.shape(f ? "armR" : "armL", fur, f ? mirror(p) : p, { z: Z.hand + 0.5, soft: true }); }
    if (isBack(b)) for (let y = 21; y < 30; y += 2) b.dot("torso", INK, 16, y, 1, 1, Z.coat + 0.8); more?.(b);
  },
});
const paws = (id: string, fur: string, pad: string) => dressed(shoes(id, fur, pad, 52), (b) => each(b, (leg, x, k) => { const u = isSide(b) ? x + 1.6 : x + k * 1.2; b.shape(leg, fur, ellipse(u, 56, 6, 3.8), { z: Z.shoes + 1, lift: 0.08 }); if (!isBack(b)) for (const d of [-2.4, 0, 2.4]) b.shape(leg, pad, ellipse(u + d, 57, 0.8, 1.2), { z: Z.shoes + 1.1, cast: false }); }));
const magicBoots = (id: string, color: string, dark: string, gem: string) => dressed(shoes(id, color, dark, 45), (b) => each(b, (leg, x) => { b.shape(leg, "#ffffff", [[x - 3.4, 43.4], [x, 46.6], [x + 3.4, 43.4], [x + 3.2, 47], [x, 49], [x - 3.2, 47]], { z: Z.shoes + 1 }); if (!isBack(b)) b.shape(leg, gem, heart(x, 46.6, 1.9), { z: Z.shoes + 1.2 }); }));
const magicDress = (id: string, main: string, pale: string, accent: string, gem: string) => outfit(id, {
  top: "#fffafc", sleeve: "#fffafc", pants: "#fff4f8", hem: 38, flare: 0, puff: true, dress: true, skirt: { color: main, hem: 48, flare: 8 }, dye: { main, sub: accent },
  extra(b) { tiers(b, [main, pale, main], { from: 35, to: 49, flare: 9, lace: "#ffffff" }); corset(b, main, "#ffffff"); puffs(b, main, 4.8, "#ffffff"); sailor(b, main, "#ffffff", accent); backBow(b, accent, 10); chestBow(b, accent, 7, 31, gem); if (isSide(b)) b.shape("armL", "#ffffff", ellipse(24.8, 41, 2.6, 3.4), { z: Z.hand + 1 }); else cuffs(b, "#ffffff"); },
});

const reindeerSuit: ThemeSet = { id: "mascot-reindeer", name: "놀이공원 루돌프", pieces: [
  [reindeerHead, "빨간 코 루돌프 탈", "epic"],
  [plush("outfit.reindeer-suit", FUR, CREAM), "루돌프 인형옷", "rare"],
  [paws("shoes.hoof-slippers", "#6c4434", "#e0b878"), "말랑한 발굽 신발", "uncommon"],
  [extra("accessory.jingle-harness", (b) => { const s = isSide(b), z = Z.head + 1; b.shape("torso", "#c8343c", s ? [[17, 30], [31, 30], [31, 34], [17, 34]] : [[13, 31], [24, 34], [35, 31], [35, 35], [24, 38.4], [13, 35]], { z }); if (isBack(b)) return; for (const [x, y] of s ? [[22, 33], [29, 33]] as const : [[16, 34.4], [24, 38], [32, 34.4]] as const) { b.shape("torso", GOLD, ellipse(x, y, 2.6, 2.6), { z: z + 0.2 }); b.dot("torso", "#6c3c20", Math.round(x / 1.5) - 1, Math.round(y / 1.5), 2, 1, z + 0.3); } }), "썰매 방울 가슴띠", "uncommon"],
  [held("hand.welcome-sign", 20, (h) => { h.line("#9c6c48", 0, -8, 0, 20, 2); h.put("#7c5038", [[-12, 17], [12, 17], [12, 33], [-12, 33]]); h.put("#fff4dc", [[-10.4, 18.6], [10.4, 18.6], [10.4, 31.4], [-10.4, 31.4]], { cast: false }); h.put("#e8586c", heart(0, -25, 4).map(([x, y]) => [x, -y] as const), { cast: false }); for (const x of [-7, 7]) h.put("#f0b040", star(x, 25, 2.8, 1.2), { cast: false }); }), "어서 오세요 팻말", "rare"],
  [coolReindeer, "선글라스 낀 루돌프 탈", "rare"],
] };
const pinkGirl: ThemeSet = { id: "mascot-pink", name: "분홍 마법소녀", pieces: [
  [pinkMagical, "분홍 마법소녀 탈", "epic"],
  [magicDress("outfit.pink-magical", "#f080b0", "#ffc8dc", "#9c3cc8", "#ffe08c"), "분홍 마법소녀 드레스", "epic"],
  [magicBoots("shoes.pink-magical", "#f080b0", "#a83c74", "#9c3cc8"), "하트 마법 장화", "uncommon"],
  [held("hand.heart-wand", 14, (h) => { h.line("#fff4fa", 0, -6, 0, 15, 2); for (const y of [-4, 1, 6, 11]) h.line("#f080b0", -1, y, 1, y + 1.4, 1.2, { cast: false }); h.put(GOLD, mirrored([[0, 14], [5, 16], [10, 21], [10.6, 27], [6, 31], [0, 28]]), { soft: true }); h.put("#f0508c", mirrored([[0, 16], [4.4, 18.4], [8, 22.4], [8, 26.6], [5, 28.6], [0, 25.4]]), { soft: true, lift: 0.12 }); h.put("#ffd0e4", ellipse(-4, 25, 1.7, 1.6), { cast: false }); for (const k of [-1, 1]) h.put("#ffffff", [[k * 8, 20], [k * 16, 26], [k * 15, 21], [k * 13, 18], [k * 7, 16]], { lift: 0.1 }); h.put(GOLD, star(0, 34, 4, 1.7).map(([x, y]) => [x, 68 - y] as const)); }), "날개 하트 요술봉", "epic"],
  [wings("back.heart-wings", (put) => { for (const [i, p] of ([[[2, 26], [10, 40], [22, 46], [31, 42], [29, 33], [18, 26]], [[3, 24], [18, 27], [28, 30], [27, 22], [17, 18]], [[3, 22], [16, 19], [22, 17], [19, 11], [10, 13]]] as Point[][]).entries()) put(["#fff4fa", "#ffd4e8", "#ffb4d4"][i]!, p, { soft: true, fade: { to: "#f08cb8", from: 30 + i * 6, until: 50 } }); put("#f0508c", ellipse(5, 25, 3.4, 3.4)); }), "하트 솜 날개", "rare"],
  [beast("pet.magic-cat", -15, 24, { w: "#fff8fc", p: "#f8a8cc", k: INK, v: "#9c3cc8", y: "#ffd860", g: "#34b878", s: "#e4d0e8" }, ["w         w ", "ww       ww ", "wpw     wpw ", "wwwwwyywwww ", "wwwwwyywwww ", "wggwwwwwggw ", "wgkwwwwwgkw ", "wwpwwkkwpww ", " wwwwwwwww  ", "  vvvyvvv  w", "  wwwwwww ww", " wwwwwwwwww ", " ww ww wwsw "], ["w         w ", "ww       ww ", "wpw     wpw ", "wwwwwyywwww ", "wwwwwyywwww ", "wwwwwwwwwww ", "wkkwwwwwkkw ", "wwpwwkkwpww ", " wwwwwwwww w", "  vvvyvvv ww", "  wwwwwwwww ", " wwwwwwwwww ", " ww ww wwsw "]), "별 이마 요정 고양이", "rare"],
] };
const moonGirl: ThemeSet = { id: "mascot-moon", name: "달빛 마법소녀", pieces: [
  [moonMagical, "달빛 마법소녀 탈", "epic"],
  [magicDress("outfit.moon-magical", "#5474d0", "#c0ccf8", "#e8b848", "#8ce0f8"), "달빛 마법소녀 드레스", "epic"],
  [magicBoots("shoes.moon-magical", "#5474d0", "#2c3c80", "#ffe08c"), "달빛 마법 장화", "uncommon"],
  [held("hand.crescent-wand", 20, (h) => { h.line("#e8ecff", 0, -8, 0, 18, 2); h.line("#5474d0", 0, 0, 0, 10, 1, { cast: false }); h.put(GOLD, crescent(1, -27, 9).map(([x, y]) => [x, -y] as const), { lift: 0.15 }); h.put("#8ce0f8", diamond(2.6, 27, 3, 4.4), { lift: 0.2 }); h.put("#fff8d8", star(9, -35, 3.6, 1.5).map(([x, y]) => [x, -y] as const)); h.line("#c0ccf8", -1, 17, -6, 8, 1.6); h.line("#e8b848", 1, 17, 5, 7, 1.6); }), "초승달 요술봉", "rare"],
  [wings("back.moon-ribbons", (put) => { put("#5474d0", [[2, 27], [12, 42], [26, 46], [30, 38], [22, 33], [12, 28]], { soft: true, fade: { to: "#c0ccf8", from: 28, until: 46 } }); put("#e8b848", [[3, 24], [14, 25], [24, 18], [30, 6], [22, 9], [14, 16], [4, 20]], { soft: true, fade: { to: "#fff0b0", from: 24, until: 6 } }); put("#fff4c0", star(27, 42, 4, 1.7)); }), "달무리 리본 날개", "rare"],
] };
export const MASCOT_SETS = [reindeerSuit, pinkGirl, moonGirl] as const satisfies readonly ThemeSet[];
/** 세트에 속하지 않는 탈과 인형옷 */
export const MASCOTS: readonly Piece[] = [
  [sunMagical, "햇살 마법소녀 탈", "epic"],
  ...HEADS,
  [plush("outfit.bear-suit", "#b07c4c", "#f0d8ac", (b) => chestBow(b, "#d8485c", 5)), "포근한 곰 인형옷", "rare"],
  [plush("outfit.rabbit-suit", "#fbf2ee", "#f8c0c8"), "보송한 토끼 인형옷", "rare"],
  [paws("shoes.plush-paws", "#fbf2ee", "#f8a8b4"), "커다란 솜 발", "uncommon"],
];
