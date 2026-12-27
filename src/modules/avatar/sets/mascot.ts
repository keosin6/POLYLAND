import { beast } from "../beasts";
import { shoes } from "../gear";
import { held, mirrored } from "../held";
import { outfit } from "../outfits";
import { dressed, each, extra } from "../splendor";
import { wings } from "../wings";
import { backBow, bow, chestBow, corset, crescent, cuffs, diamond, ellipse, front, GOLD, heart, INK, isBack, isSide, mirror, pair, puffs, sailor, stamp, star, tiers, Z, type Brush, type DrawnPart, type Piece, type Point, type ThemeSet } from "./kit";

// 인형탈 상자: 머리에 통째로 쓰는 탈과 인형옷. 탈은 안경 칸에 쓰므로 그 위에 모자를 겹쳐 쓸 수 있다.
const M = Z.glasses, CREAM = "#fff2dc", BLUSH = "#f08c90";
const suitHead = (id: string, draw: DrawnPart["draw"]): DrawnPart => ({ id, slot: "glasses", encloses: true, draw });

/** 솜을 채운 둥근 머리. 옆모습은 앞뒤로 조금 짧다. */
const skull = (b: Brush, color: string, { w = 14.6, top = 4.6, bottom = 31, z = M as number } = {}) => {
  const k = isSide(b) ? 0.94 : 1, x = w * k;
  b.shape("head", color, [[24, top], [24 + x * 0.62, top + 1.8], [24 + x * 0.94, top + 8], [24 + x, top + 15], [24 + x * 0.8, bottom - 3.6], [24 + x * 0.4, bottom], [24 - x * 0.4, bottom], [24 - x * 0.8, bottom - 3.6], [24 - x, top + 15], [24 - x * 0.94, top + 8], [24 - x * 0.62, top + 1.8]], { z, soft: true, lift: 0.06 });
  // 등에서 보면 박음질한 선이 있다.
  if (isBack(b)) for (let y = 7; y < 18; y += 2) b.dot("head", INK, 16, y, 1, 1, z + 0.4);
};
/** 단추처럼 반짝이는 눈 */
const buttons = (b: Brush, y = 12, color = INK, [l, r, s]: readonly [number, number, number] = [10, 19, 20]) => { if (!isBack(b)) for (const x of isSide(b) ? [s] : [l, r]) { b.dot("head", color, x, y, isSide(b) ? 2 : 3, 4, M + 3); b.dot("head", "#ffffff", x + 1, y + 1, 1, 1, M + 3.1); } };
const cheeks = (b: Brush, color = BLUSH, y = 16) => { if (!isBack(b)) for (const x of isSide(b) ? [17] : [8, 21]) b.dot("head", color, x, y, isSide(b) ? 2 : 3, 1, M + 2.8); };
/** 도톰한 주둥이와 코, 웃는 입 */
const muzzle = (b: Brush, color: string, nose: string, { w = 6.4, h = 4.4, y = 24.4, big = 0 } = {}) => {
  if (isBack(b)) return;
  const s = isSide(b), x = s ? 36.4 : 24;
  b.shape("head", color, ellipse(x, y, s ? w * 0.72 : w, h), { z: M + 1.5, lift: 0.1 });
  b.shape("head", nose, ellipse(s ? x + 2.8 : x, y - 2 - big * 0.2, 2.3 + big, 1.6 + big), { z: M + 3, lift: 0.1 });
  if (big) b.dot("head", "#ffffff", s ? 25 : 15, 14, 1, 1, M + 3.2);
  if (!s) { b.dot("head", INK, 15, 17, 2, 1, M + 2.9); b.dot("head", INK, 13, 18, 2, 1, M + 2.9); b.dot("head", INK, 17, 18, 2, 1, M + 2.9); } else b.dot("head", INK, 23, 18, 3, 1, M + 2.9);
};
/** 귀. 앞뒤에서는 한 쌍, 옆에서는 하나와 뒤쪽 하나다. */
const ears = (b: Brush, color: string, inner: string | null, p: readonly Point[], q: readonly Point[] = [], always = false) => { const over = always || isSide(b); pair(b, color, p, { z: M + (over ? 1 : -0.5), soft: true }, 1); if (inner && !isBack(b)) pair(b, inner, q, { z: M + (over ? 1.1 : -0.4), cast: false }, 1); };
const ROUND = ellipse(12.6, 7.4, 5.4, 5.2), ROUND_IN = ellipse(12.8, 7.8, 3, 3);
const CAT: Point[] = [[10, 14], [8.6, -1], [20, 6]], CAT_IN: Point[] = [[12, 9], [11, 3], [16.6, 6]];
const FLOP: Point[] = [[15, 6], [9, 6.6], [5, 13], [4.6, 22], [8, 25.4], [11.6, 21], [12.6, 13]];

interface Animal { fur: string; ear?: string; inner?: string; ears?: "round" | "cat" | "flop" | "long"; snout?: string; nose?: string; eyes?: number; more?(b: Brush): void }
const animal = (id: string, a: Animal) => suitHead(id, (b) => {
  const { fur, ear = fur, inner = "#f4b4b4" } = a;
  if (a.ears === "round") ears(b, ear, inner, ROUND, ROUND_IN);
  if (a.ears === "cat") ears(b, ear, inner, CAT, CAT_IN);
  if (a.ears === "flop") ears(b, ear, null, FLOP, [], true);
  if (a.ears === "long") ears(b, ear, inner, [[14, 9], [10.6, -2], [11, -12], [14.6, -16], [18.6, -12], [20.4, 6]], [[15, 4], [13, -4], [13.4, -10], [15, -12], [17, -9], [17.6, 3]]);
  skull(b, fur); buttons(b, a.eyes); if (a.snout) muzzle(b, a.snout, a.nose ?? INK); cheeks(b); a.more?.(b);
});

// ---- 루돌프 ----
// 모자를 쓰면 귀와 뿔이 모자 속으로 접히고, 뿔 끝 몇 가닥만 천을 뚫고 나온다(folds).
const FUR = "#b8804a", HORN = "#c09a68", SNOW = "#fffaf2";
const TINES: readonly Point[][] = [[[31, 8], [33, 3], [32.4, -2], [34.4, -2], [35.4, 2], [38, -1.4], [39.6, -0.4], [36.6, 4.6], [40, 4], [40.4, 5.8], [35, 8.6]], [[16.6, 9], [13.6, 5], [12.6, 0.6], [14.4, 0.4], [16, 4], [17.6, 2], [19, 3], [18.4, 8]]];
const antlers = (b: Brush) => (b.folded ? TINES.forEach((p) => b.shape("head", HORN, isBack(b) ? mirror(p) : p, { z: Z.hat + 3, raw: true })) : pair(b, HORN, [[17.6, 8], [15, 1.6], [8.6, -0.4], [3.6, -5.6], [3.4, -9], [6, -9], [7.6, -5.4], [11.6, -3.4], [10.4, -13], [12.4, -15], [14.6, -13], [15, -5], [16.4, -11], [19, -11.4], [19.2, -4], [21, 7.4]], { z: M - 0.6, soft: true }));
const reindeer = (b: Brush) => {
  antlers(b); if (!b.folded) ears(b, FUR, SNOW, [[13, 12], [5, 5], [1, 5.6], [1.6, 11], [5, 16], [11, 17]], [[10.6, 12.6], [5, 7.4], [3.4, 8], [4, 11], [7, 14]]); skull(b, FUR);
  if (isBack(b)) return;
  const s = isSide(b);
  b.shape("head", SNOW, s ? [[27, 21], [36, 20], [39.4, 24], [36, 29.6], [27, 30.6], [21, 27], [22, 22]] : [[9.6, 19], [19, 23], [24, 21.6], [29, 23], [38.4, 19], [37, 25.4], [31, 30.8], [17, 30.8], [11, 25.4]], { z: M + 1, soft: true });
  for (const x of s ? [31] : [15.6, 32.4]) b.shape("head", SNOW, ellipse(x, 18.4, 5.4, 7), { z: M + 1.1, cast: false });
};
const redNose = (b: Brush) => {
  if (isBack(b)) return; const s = isSide(b), z = M + 3;
  b.shape("head", "#f03838", ellipse(s ? 39.6 : 24, 24, 3.2, 2.9), { z, lift: 0.12 }); b.spark("head", "#ffc8c0", s ? 26 : 15, 15, 0);
  if (s) { b.dot("head", INK, 21, 18, 4, 1, z); b.dot("head", INK, 20, 17, 1, 1, z); } else { b.dot("head", INK, 11, 18, 1, 1, z); b.dot("head", INK, 12, 19, 8, 1, z); b.dot("head", INK, 20, 18, 1, 1, z); }
};
/** 크고 둥근 갈색 눈 */
const doeEyes = (b: Brush) => { if (!isBack(b)) for (const x of isSide(b) ? [19] : [8, 19]) for (const [j, row] of [" kkk ", "kbbwk", "kbkkk", "kbkkk", " kbk "].entries()) [...row].forEach((c, i) => { if (c !== " ") b.dot("head", { k: "#38221c", b: "#a86c38", w: "#ffffff" }[c]!, x + i, 10 + j, 1, 1, M + 3); }); };
const foldingHead = (id: string, draw: DrawnPart["draw"]): DrawnPart => ({ ...suitHead(id, draw), folds: true });
export const reindeerHead = foldingHead("glasses.reindeer-head", (b) => { reindeer(b); doeEyes(b); redNose(b); });
export const coolReindeer = foldingHead("glasses.cool-reindeer-head", (b) => {
  reindeer(b); redNose(b); if (isBack(b)) return; const s = isSide(b), z = M + 4;
  b.dot("head", INK, s ? 14 : 7, 11, s ? 10 : 18, 1, z); for (const x of s ? [18] : [8, 17]) { const w = s ? 6 : 7; b.dot("head", INK, x, 12, w, 3, z); b.dot("head", INK, x + 1, 15, w - 2, 1, z); b.dot("head", "#5c6c9c", x + 1, 12, 2, 1, z + 0.1); b.dot("head", "#a8b8e0", x + 1, 12, 1, 1, z + 0.2); b.dot("head", "#5c6c9c", x + w - 3, 13, 1, 2, z + 0.1); }
});

// ---- 마법소녀 ----
type Iris = readonly [deep: string, mid: string, light: string];
const animeEyes = (b: Brush, [d, m, l]: Iris) => {
  if (isBack(b)) return;
  const rows = ["kkkk", "wdhd", "wdmd", "wmmm", "kllk"], c = { k: INK, w: "#ffffff", h: "#ffffff", d, m, l }, s = isSide(b);
  if (s) { stamp(b, "head", ["kkk", "wdh", "wdm", "wmm", "kll"], c, 19, 12, M + 3, { line: null }); b.dot("head", INK, 18, 12, 1, 2, M + 3); }
  else { stamp(b, "head", rows, c, 10, 12, M + 3, { line: null }); stamp(b, "head", rows.map((r) => [...r].reverse().join("")), c, 18, 12, M + 3, { line: null }); b.dot("head", INK, 9, 13, 1, 1, M + 3); b.dot("head", INK, 22, 13, 1, 1, M + 3); }
  const x = s ? 22 : 15; b.dot("head", "#a82c48", x, 18, s ? 1 : 2, 1, M + 3); b.dot("head", "#f06c80", x, 19, s ? 1 : 2, 1, M + 3); cheeks(b, "#f8a0a4", 17);
};
/** 펠트로 만든 큰 머리카락. 앞머리가 뾰족뾰족 내려오고 옆머리 끝이 삐친다. */
const feltHair = (b: Brush, color: string, long = 31) => {
  const s = isSide(b), hair = { grain: "hair" as const };
  if (isBack(b)) { b.shape("head", color, [[24, 2.6], [15, 4.4], [9, 11], [8, 20], [5, 26], [10, 25], [7.6, long + 1], [14, long - 2], [15, long + 3], [20, long - 1], [24, long + 4], [28, long - 1], [33, long + 3], [34, long - 2], [40.4, long + 1], [38, 25], [43, 26], [40, 20], [39, 11], [33, 4.4]], { z: M + 1, ...hair }); return; }
  if (s) {
    b.shape("head", color, [[26, 2.6], [16, 4], [9.6, 10], [8.4, 20], [4.6, 27], [10, 26], [9, long + 2], [15, long - 1], [18, long + 3], [22, 24], [24, 17], [27, 20], [30, 15.6], [33.6, 18.6], [38, 15], [36, 8], [32, 4]], { z: M + 2, ...hair }); return;
  }
  b.shape("head", color, [[12, 8], [8.4, 18], [4, 25.6], [9.4, 25], [7, long], [12.6, long - 3], [14, long + 2], [15.6, 24], [14.4, 14], [33.6, 14], [32.4, 24], [34, long + 2], [35.4, long - 3], [41, long], [38.6, 25], [44, 25.6], [39.6, 18], [36, 8]], { z: M + 1.6, ...hair });
  b.shape("head", color, [[24, 2.4], [15, 4], [9.6, 10], [9.6, 18], [13, 20.4], [15.4, 16.6], [18, 20], [21, 16.4], [24, 21.4], [27, 16.4], [30, 20], [32.6, 16.6], [35, 20.4], [38.4, 18], [38.4, 10], [33, 4]], { z: M + 2, ring: 5.4, ...hair });
};
const SKIN = "#ffe2c4";
const magical = (id: string, hair: string, iris: Iris, back: ((b: Brush) => void) | null, top: (b: Brush) => void) => suitHead(id, (b) => { back?.(b); skull(b, SKIN, { w: 13.4 }); feltHair(b, hair); animeEyes(b, iris); top(b); });
const PINK = "#f47cb0", STRAND = "#cc4c8c", VIOLET = "#9c34cc";
/** 크고 또렷한 초록 눈에, 이를 드러내지 않고 작게 벌린 입 */
const gentleFace = (b: Brush) => {
  const s = isSide(b), z = M + 3, c = { k: INK, w: "#ffffff", d: "#147048", m: "#2cb478", l: "#8cf0b4", r: "#d83c5c", p: "#f88c9c" };
// 얼굴은 그늘 없이 고르게 칠하고 턱 끝만 살짝 어둡게 한다.
  for (const [x, y, w, h, tone] of s ? [[15, 10, 10, 9, "#fbd8b4"], [16, 19, 8, 1, "#eebc94"]] as const : [[9, 10, 14, 9, "#fbd8b4"], [10, 19, 12, 1, "#fbd8b4"], [11, 20, 10, 1, "#eebc94"]] as const) b.dot("head", tone, x, y, w, h, M + 0.5);
  const eye = ["kkkkk", "wdwwk", "wdwkk", "wmkmk", "wmlmk", " kk  "];
  if (s) { stamp(b, "head", ["kkkk", "kwwd", "kwkd", "kmkm", "kmlm", "  kk"], c, 19, 10, z, { line: null }); stamp(b, "head", ["krr", " kp", "  k"], c, 22, 17, z, { line: null }); }
  else { stamp(b, "head", eye, c, 9, 10, z, { line: null }); stamp(b, "head", eye.map((r) => [...r].reverse().join("")), c, 18, 10, z, { line: null }); stamp(b, "head", ["krrk", "kppk", " kk "], c, 14, 17, z, { line: null }); }
  for (const [x, y] of s ? [[19, 8], [20, 7], [21, 7], [22, 7]] : [[9, 8], [10, 7], [11, 7], [12, 7], [19, 7], [20, 7], [21, 7], [22, 8]]) b.dot("head", INK, x!, y!, 1, 1, z);
  for (const x of s ? [19] : [10, 20]) b.dot("head", "#ffb0a8", x, 18, 2, 1, z - 0.1);
};
/** 결이 곧고 매끈한 머리. 앞머리 끝이 뾰족하게 갈라지고 가운데 가닥이 가장 길다. */
const sleekHair = (b: Brush) => {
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
  skull(b, SKIN, { w: 13.4 }); sleekHair(b); if (!isBack(b)) gentleFace(b);
  for (const f of [-1, 1]) b.shape("head", VIOLET, ([[1, 0.6], [6, -3], [13, -5.6], [17.6, -3], [18, 3], [14.6, 7], [7, 4.6], [1, 3.6]] as const).map(([dx, y]) => [x + dx * f * w, y] as const), { z, soft: true });
  b.shape("head", "#b050dc", [[x - 3, -2.6], [x + 3, -2.6], [x + 3.4, 4.6], [x - 3.4, 4.6]], { z: z + 0.3, soft: true });
  if (!s) for (const [dx, y, len] of [[-7, 0, 3], [-6, 1, 2], [4, 0, 3], [4, 1, 2]] as const) b.dot("head", "#6c2098", 16 + dx, y, len, 1, z + 0.1);
});
export const moonMagical = magical("glasses.moon-magical-head", "#5c8ce0", ["#8c5414", "#e8a838", "#fff0a0"], (b) => {
  const s = isSide(b); for (const flip of s ? [false] : [false, true]) { const p: Point[] = [[11, 7], [3, 5], [-4, 12], [-7, 26], [-5, 40], [-1, 47], [1, 38], [5, 44], [6, 30], [8, 18], [13, 14]], q = s ? p.map(([x, y]) => [x + 4, y] as const) : p; b.shape("head", "#5c8ce0", flip ? mirror(q) : q, { z: isBack(b) ? M + 0.5 : M - 1, soft: true, grain: "hair", fade: { to: "#b8a0f0", from: 20, until: 46 } }); }
}, (b) => { pair(b, GOLD, ellipse(9.6, 9, 3.4, 3.4), { z: M + 4 }, 4); if (!isBack(b)) b.shape("head", "#ffe08c", crescent(isSide(b) ? 31 : 24, 5.4, 4.6), { z: M + 4, lift: 0.2 }); });
export const sunMagical = magical("glasses.sun-magical-head", "#f0c04c", ["#8c1c3c", "#e04c64", "#ffb4b0"], null, (b) => { pair(b, "#f0c04c", ellipse(12, 3, 6, 5.6), { z: M + 3.5, grain: "hair" }); pair(b, "#e8486c", heart(12, 8, 3.8), { z: M + 4 }); if (!isBack(b)) { const x = isSide(b) ? 32 : 24; b.shape("head", GOLD, [[x - 7, 8], [x, 10], [x + 7, 8], [x + 6, 5], [x + 3, 7], [x, 1.6], [x - 3, 7], [x - 6, 5]], { z: M + 4 }); b.shape("head", "#e8486c", ellipse(x, 6.6, 1.5, 1.7), { z: M + 4.1, cast: false }); } });

// ---- 동물 탈 ----
const mark = (b: Brush, color: string, spots: readonly (readonly [number, number, number, number])[]) => { if (front(b)) for (const [x, y, w, h] of spots) b.dot("head", color, x, y, w, h, M + 1); };
const beak = (b: Brush, color: string, dark: string, long = 0, w = 5) => { if (isBack(b)) return; if (isSide(b)) { b.shape("head", color, [[33, 19], [42 + long, 22.4], [33, 25]], { z: M + 3 }); b.shape("head", dark, [[33, 23.4], [39 + long, 23.4], [33, 27]], { z: M + 2.9 }); return; } b.shape("head", dark, [[24 - w * 0.8, 23], [24 + w * 0.8, 23], [24, 28.6]], { z: M + 2.9 }); b.shape("head", color, [[24 - w, 21.4], [24, 19], [24 + w, 21.4], [24, 25.6]], { z: M + 3, lift: 0.1 }); };
export const HEADS: readonly Piece[] = [
  [animal("glasses.bear-head", { fur: "#b07c4c", ears: "round", inner: "#f0c890", snout: "#f0d8ac", nose: "#4c2c28", more: (b) => { if (!isBack(b)) bow(b, "head", "#d8485c", isSide(b) ? 15 : 34, 5, 5, M + 4, 0); } }), "리본 곰 탈", "uncommon"],
  [animal("glasses.rabbit-head", { fur: "#fbf2ee", ears: "long", inner: "#f8a8b4", snout: "#ffffff", nose: "#f07c90", more: (b) => { if (front(b)) { b.dot("head", "#ffffff", 15, 19, 2, 2, M + 3); b.dot("head", INK, 15, 21, 2, 1, M + 3); } } }), "하얀 토끼 탈", "rare"],
  [animal("glasses.calico-head", { fur: "#fff4e4", ears: "cat", snout: "#ffffff", nose: "#f0889c", more: (b) => { b.shape("head", "#e8944c", isSide(b) ? [[14, 7], [24, 5], [25, 13], [16, 17]] : [[11, 9], [19, 5.6], [20, 12], [13, 17]], { z: M + 0.5, soft: true, cast: false }); if (!isSide(b)) b.shape("head", "#4c3c48", [[28, 5.4], [36, 8], [37, 15], [31, 12]], { z: M + 0.5, soft: true, cast: false }); mark(b, INK, [[4, 15, 4, 1], [4, 17, 3, 1], [24, 15, 4, 1], [25, 17, 3, 1]]); } }), "삼색 고양이 탈", "rare"],
  [animal("glasses.panda-head", { fur: "#fdfaf4", ear: "#2c2c3c", ears: "round", inner: "#4c4c60", snout: "#ffffff", nose: "#2c2c3c", more: (b) => { if (isBack(b)) return; for (const [x, k] of isSide(b) ? [[31, 1]] as const : [[17, 1], [31, -1]] as const) b.shape("head", "#2c2c3c", [[x - 3.6, 17 + k], [x, 15.4], [x + 3.6, 17 - k], [x + 3, 24], [x - 1, 25.6], [x - 4, 23]], { z: M + 1, soft: true, cast: false }); for (const x of isSide(b) ? [20] : [11, 19]) { b.dot("head", "#ffffff", x, 12, 2, 2, M + 3.4); b.dot("head", "#2c2c3c", x + 1, 13, 1, 1, M + 3.5); } } }), "졸린 판다 탈", "uncommon"],
  [animal("glasses.shiba-head", { fur: "#e09c50", ears: "cat", inner: "#ffe4c4", more: (b) => { if (isBack(b)) return; const s = isSide(b); b.shape("head", CREAM, s ? [[27, 21], [36, 20], [39, 24], [35, 30], [25, 29]] : [[11, 20], [18, 21.6], [24, 18.6], [30, 21.6], [37, 20], [35, 28], [29, 31], [19, 31], [13, 28]], { z: M + 1, soft: true, cast: false }); for (const x of s ? [21] : [11, 19]) b.dot("head", CREAM, x, 9, 2, 1, M + 3); muzzle(b, "#fffaf0", INK, { w: 5.4 }); if (!s) { b.dot("head", "#f07c8c", 15, 19, 2, 2, M + 3); } } }), "혀 내민 시바 탈", "rare"],
  [animal("glasses.fox-head", { fur: "#e8743c", ear: "#e8743c", ears: "cat", inner: "#3c2834", more: (b) => { if (isBack(b)) return; const s = isSide(b); b.shape("head", "#fff6ec", s ? [[26, 22], [38, 21], [42, 24.4], [34, 30], [25, 29]] : [[9.6, 21], [18, 22.6], [24, 27], [30, 22.6], [38.4, 21], [33, 28], [24, 32], [15, 28]], { z: M + 1, cast: false }); b.shape("head", INK, ellipse(s ? 41 : 24, 24.4, 2, 1.7), { z: M + 3 }); for (const x of s ? [19] : [9, 18]) b.dot("head", INK, x, 11, s ? 4 : 5, 1, M + 3.2); } }), "눈웃음 여우 탈", "rare"],
  [animal("glasses.tiger-head", { fur: "#f0a03c", ears: "round", inner: "#fff0d8", snout: "#fff8ec", nose: "#d8586c", more: (b) => { const z = M + 1, c = "#3c2830"; if (isSide(b)) { for (const x of [13, 18, 23]) b.shape("head", c, [[x, 6], [x + 2.4, 5], [x + 3, 13], [x + 1.4, 14]], { z, cast: false }); return; } b.shape("head", c, [[22, 5], [26, 5], [25, 12], [23, 12]], { z, cast: false }); for (const f of [false, true]) for (const p of [[[15, 7], [18, 5.4], [20, 12]], [[9.6, 17], [14, 18.6], [9.8, 20]], [[10, 23], [14, 23.6], [11, 26]]] as Point[][]) b.shape("head", c, f ? mirror(p) : p, { z, cast: false }); } }), "어흥 호랑이 탈", "rare"],
  [animal("glasses.pig-head", { fur: "#f8b0b8", inner: "#e87c90", more: (b) => { pair(b, "#f090a0", [[11, 12], [7, 3], [19, 5.4], [15, 10]], { z: M + 1 }); if (isBack(b)) return; const s = isSide(b), x = s ? 37 : 24; b.shape("head", "#f07c94", ellipse(x, 23.6, s ? 3.6 : 5.6, 4), { z: M + 2, lift: 0.12 }); for (const d of s ? [25] : [14, 17]) b.dot("head", "#9c3c58", d, 15, 1, 2, M + 3); if (!s) b.dot("head", "#9c3c58", 14, 19, 4, 1, M + 3); } }), "통통한 돼지 탈", "uncommon"],
  [suitHead("glasses.toad-head", (b) => { pair(b, "#5cb060", ellipse(14.6, 6.4, 6.4, 6), { z: M - 0.3 }); skull(b, "#5cb060", { w: 16, top: 7 }); if (isBack(b)) return; const s = isSide(b); for (const x of s ? [31] : [14.6, 33.4]) { b.shape("head", "#fffbe8", ellipse(x - (s ? 4.6 : 0), 6.4, 4.2, 4), { z: M + 2 }); } for (const x of s ? [17] : [9, 21]) { b.dot("head", INK, x, 3, 2, 3, M + 3); b.dot("head", "#ffffff", x, 3, 1, 1, M + 3.1); } b.shape("head", "#e8f0b0", s ? [[24, 24], [38, 21], [36, 29], [26, 31]] : [[11, 22], [24, 25], [37, 22], [33, 29], [24, 31], [15, 29]], { z: M + 1, cast: false }); b.dot("head", "#2c5c3c", s ? 18 : 9, 15, s ? 7 : 14, 1, M + 3); if (!s) for (const x of [8, 23]) b.dot("head", "#2c5c3c", x, 14, 1, 1, M + 3); cheeks(b, "#f0907c", 13); }), "왕눈이 개구리 탈", "uncommon"],
  [animal("glasses.penguin-head", { fur: "#38487c", more: (b) => { if (isBack(b)) return; const s = isSide(b); b.shape("head", "#fbf4e8", s ? [[27, 10], [37, 13], [38, 24], [32, 30], [24, 28], [24, 16]] : [[17, 9], [24, 13], [31, 9], [37, 16], [35, 26], [24, 31], [13, 26], [11, 16]], { z: M + 1, soft: true, cast: false }); beak(b, "#f8b040", "#d87c30", -3, 4); } }), "아기 펭귄 탈", "uncommon"],
  [animal("glasses.chick-head", { fur: "#fbd850", more: (b) => { for (const [x, y] of [[20, -3], [24, -6], [28, -3]] as const) b.shape("head", "#fbd850", [[22, 7], [x - 1.6, y + 2], [x, y], [x + 1.6, y + 2], [26, 7]], { z: M - 0.2 }); beak(b, "#f08c3c", "#c85c2c", -2); } }), "삐약 병아리 탈", "uncommon"],
  [animal("glasses.koala-head", { fur: "#a0a8bc", more: (b) => { pair(b, "#a0a8bc", ellipse(8.6, 11, 7, 7), { z: M - 0.5, grain: "hair" }); if (!isBack(b)) pair(b, "#f4dce0", ellipse(8.4, 11.4, 4, 4.2), { z: M - 0.4, cast: false }); if (isBack(b)) return; const s = isSide(b); b.shape("head", "#343448", ellipse(s ? 37 : 24, 21.4, s ? 2.6 : 3.4, 4.6), { z: M + 3, lift: 0.14 }); if (!s) b.dot("head", INK, 14, 19, 4, 1, M + 3); } }), "느긋한 코알라 탈", "uncommon"],
  [animal("glasses.lion-head", { fur: "#f0bc60", ears: "round", inner: "#fff0d0", snout: "#fff6e4", nose: "#7c4434", more: (b) => { const s = isSide(b); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, cx = s ? 20 : 24, x = cx + Math.cos(a) * 16.4, y = 17.6 + Math.sin(a) * 14.4; if (s && Math.cos(a) > 0.55) continue; b.shape("head", i % 2 ? "#a8542c" : "#c46c34", [[cx + Math.cos(a - 0.26) * 13, 17.6 + Math.sin(a - 0.26) * 12], [x + Math.cos(a) * 3, y + Math.sin(a) * 3], [cx + Math.cos(a + 0.26) * 13, 17.6 + Math.sin(a + 0.26) * 12]], { z: isBack(b) ? M + 1 : M - 0.7, grain: "hair" }); } if (isBack(b)) b.shape("head", "#b86030", ellipse(24, 17.6, 13, 12), { z: M + 1.1, grain: "hair" }); } }), "갈기 두른 사자 탈", "epic"],
  [suitHead("glasses.horse-head", (b) => {
    const c = "#9c6844", s = isSide(b), mane = "#3c2830"; pair(b, c, [[15, 9], [13, -3], [21, 5]], { z: M - 0.4 });
    if (s) { b.shape("head", c, [[17, 3], [27, 3], [36, 10], [50, 20], [52, 27], [46, 31], [34, 27], [30, 32], [15, 32], [13, 14]], { z: M, soft: true }); b.shape("head", "#f0d4b8", [[44, 17], [51, 21], [52, 27], [46, 31], [41, 28]], { z: M + 1, cast: false }); b.dot("head", INK, 32, 14, 1, 2, M + 3); b.dot("head", INK, 27, 19, 7, 1, M + 3); b.dot("head", "#ffffff", 28, 18, 5, 1, M + 3); buttons(b, 8, INK, [0, 0, 20]); b.shape("head", mane, [[27, -2], [18, 0], [10, 8], [7, 20], [9, 34], [15, 28], [15, 14], [20, 6]], { z: M + 2, grain: "hair" }); return; }
    b.shape("head", c, [[16, 5], [32, 5], [35, 14], [33, 24], [32.6, 36], [28, 40], [20, 40], [15.4, 36], [15, 24], [13, 14]], { z: M, soft: true }); if (isBack(b)) { b.shape("head", mane, [[20, 0], [28, 0], [30, 14], [28, 36], [24, 41], [20, 36], [18, 14]], { z: M + 1, grain: "hair" }); return; }
    b.shape("head", "#f0d4b8", ellipse(24, 34, 9, 6.4), { z: M + 1 }); b.shape("head", "#fff4e4", [[22.6, 9], [25.4, 9], [26.4, 27], [21.6, 27]], { z: M + 0.9, cast: false }); for (const x of [12, 19]) b.dot("head", INK, x, 21, 1, 2, M + 3); b.dot("head", INK, 13, 24, 6, 2, M + 3); b.dot("head", "#ffffff", 13, 24, 6, 1, M + 3.1); for (const x of [14, 16, 18]) b.dot("head", INK, x, 24, 1, 1, M + 3.2);
    for (const x of [9, 20]) { b.dot("head", "#ffffff", x, 10, 3, 4, M + 3); b.dot("head", INK, x + (x < 15 ? 1 : 0), 11, 2, 2, M + 3.1); } b.shape("head", mane, [[19, 6], [21, -3], [27, -4], [30, 5], [27, 14], [24, 9], [21, 13]], { z: M + 2, grain: "hair" });
  }), "얼빠진 말 탈", "epic"],
  [suitHead("glasses.pigeon-head", (b) => { const s = isSide(b); skull(b, "#8c98b8", { w: 13, top: 5 }); b.shape("head", "#4c9c84", s ? [[14, 25], [32, 25], [33, 33], [13, 33]] : [[12.6, 25], [24, 27], [35.4, 25], [36, 32], [24, 35], [12, 32]], { z: M + 1, fade: { to: "#9c5cb0", from: 27, until: 34 } }); if (isBack(b)) return; for (const x of s ? [18] : [8, 20]) { b.dot("head", "#f0843c", x, 10, 4, 4, M + 3); b.dot("head", INK, x + 1, 11, 2, 2, M + 3.1); b.dot("head", "#ffffff", x + 1, 11, 1, 1, M + 3.2); } beak(b, "#4c4c60", "#343448", 1, 3.6); if (!s) b.shape("head", "#fff8f0", ellipse(24, 19.6, 3.2, 1.8), { z: M + 3.2 }); else b.shape("head", "#fff8f0", ellipse(35, 19.4, 2.6, 1.8), { z: M + 3.2 }); }), "멍한 비둘기 탈", "rare"],
  [suitHead("glasses.snowman-head", (b) => { const s = isSide(b); skull(b, "#f6f3ec", { w: 15 }); b.shape("head", "#d0404c", [[10, 28.4], [24, 31], [38, 28.4], [38, 33], [24, 35.4], [10, 33]], { z: M + 1 }); if (isBack(b)) return; b.shape("head", "#d0404c", [[31, 31], [37, 30], [38, 42], [32, 43]], { z: M + 1.2 }); b.shape("head", "#fff0e0", [[31.6, 38], [37.6, 37.4], [37.8, 39.4], [31.8, 40]], { z: M + 1.3, cast: false }); buttons(b, 11, "#2c2c40"); cheeks(b, "#f8b0b8", 15); if (s) b.shape("head", "#f08838", [[36, 17], [48, 21.6], [36, 23]], { z: M + 3 }); else b.shape("head", "#f08838", [[21.6, 18.6], [25, 18], [33, 23.6], [22, 22.4]], { z: M + 3 }); if (!s) for (const [x, y] of [[11, 17], [13, 18], [15, 19], [17, 19], [19, 18]] as const) b.dot("head", "#2c2c40", x, y, 1, 1, M + 3); }), "당근 코 눈사람 탈", "rare"],
  [animal("glasses.duck-head", { fur: "#fffaf0", more: (b) => { if (isBack(b)) return; if (isSide(b)) { b.shape("head", "#f8a83c", [[33, 19], [46, 20.4], [47, 23.4], [33, 25]], { z: M + 3, soft: true }); b.shape("head", "#d87c2c", [[33, 24], [44, 24], [42, 27.6], [33, 28]], { z: M + 2.9 }); } else { b.shape("head", "#d87c2c", ellipse(24, 26, 6.4, 2.8), { z: M + 2.9 }); b.shape("head", "#f8a83c", [[16, 22], [20, 20.4], [24, 21.4], [28, 20.4], [32, 22], [31, 25.6], [24, 26.4], [17, 25.6]], { z: M + 3, soft: true, lift: 0.1 }); } b.shape("head", "#58a4dc", [[17, 6], [24, 3], [31, 6], [30, 9], [24, 7.4], [18, 9]], { z: M + 3 }); } }), "꽥꽥 오리 탈", "uncommon"],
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
