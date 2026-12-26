import { cloak } from "./outfits";
import { ellipse, type Point, type Ramp } from "./shading";
import { Z, type DrawnPart, type Paint } from "./sprite";

// 등에 다는 것. 왼쪽 날개 하나만 그리면 앞, 뒤, 옆모습이 모두 만들어진다.
type Put = (color: string | Ramp, points: readonly Point[], paint?: Paint) => void;
type Glow = (color: string, x: number, y: number, beat?: 0 | 1) => void;

const back = (id: string, draw: DrawnPart["draw"]): DrawnPart => ({ id, slot: "back", draw });
const wings = (id: string, draw: (put: Put, glow: Glow) => void): DrawnPart => back(id, (b) => {
  const { facing } = b;
  const pass = (at: (p: Point) => Point, flip: boolean, z: number, lift: number, glowing = true) => draw(
    (color, points, paint = {}) => { const moved = points.map(at); b.shape("float", color, flip ? [...moved].reverse() : moved, { ...paint, z, lift: (paint.lift ?? 0) + lift }); },
    (color, x, y, beat) => { if (glowing) { const [gx, gy] = at([x * 1.5 + 0.75, y * 1.5 + 0.75]); b.spark("float", color, Math.floor(gx / 1.5), Math.floor(gy / 1.5), beat); } },
  );
  const same = (p: Point) => p, other = ([x, y]: Point): Point => [48 - x, y];
  if (facing === "side") {
    pass(([x, y]) => [x * 0.9 + 4.4, y - 1.6], false, Z.behind, -0.4, false);
    pass(([x, y]) => [x * 0.94 + 1.2, y + 0.6], false, Z.arm + 1, 0);
  } else {
    const z = facing === "back" ? Z.cape : Z.behind, lift = facing === "back" ? 0.05 : -0.06;
    pass(same, false, z, lift);
    pass(other, true, z, lift - 0.08);
  }
});

/** 깃털 하나. 뿌리에서 끝으로 가며 살짝 부푼다. */
const feather = ([x, y]: Point, [tx, ty]: Point, w: number): Point[] => {
  const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy), nx = (-dy / d) * w, ny = (dx / d) * w, at = (t: number, k: number): Point => [x + dx * t + nx * k, y + dy * t + ny * k];
  return [at(0, 0.7), at(0.55, 1.05), at(0.88, 0.7), [tx, ty], at(0.88, -0.7), at(0.55, -1.05), at(0, -0.7)];
};
interface Plume { long: string; tip: string; short: string; bone: string }
/** 새의 날개. 긴 깃 여섯, 짧은 깃 다섯, 날개뼈 순서로 덮는다. */
const plumage = (put: Put, c: Plume) => {
  const long: [Point, Point][] = [[[20, 34], [14, 47]], [[18, 32], [9.4, 45]], [[15, 28], [5.4, 40.6]], [[12, 24], [2, 34.6]], [[9, 20], [0.8, 27]], [[7, 17], [1.4, 18.4]]];
  long.forEach(([a, t], i) => put(c.long, feather(a, t, 2.5), { fade: { to: c.tip, from: t[1] - 9, until: t[1] + 1 }, lift: i * 0.04 }));
  const short: [Point, Point][] = [[[21, 31], [15.4, 38]], [[18, 28], [11, 35]], [[15, 24], [7.4, 30.4]], [[12, 20], [4.8, 25]]];
  for (const [a, t] of short) put(c.short, feather(a, t, 2.3), { lift: 0.08 });
  put(c.bone, [[22, 31], [17.6, 26.4], [13.6, 19.6], [8.8, 13], [5, 11.6], [4.4, 15], [8, 20], [12, 26], [17, 31.4], [21, 34]], { soft: true, lift: 0.12 });
};
export const angelWings = wings("back.angel-wings", (put, glow) => { plumage(put, { long: "#f3ead9", tip: "#f0c98c", short: "#fbf5ea", bone: "#fffdf6" }); glow("#fff6d0", 2, 13, 0); glow("#ffe6a4", 5, 29, 1); });
export const ravenWings = wings("back.raven-wings", (put, glow) => { plumage(put, { long: "#3b3654", tip: "#7a4f9a", short: "#474166", bone: "#58517c" }); glow("#c79af0", 1, 19, 0); glow("#9b7ad0", 6, 30, 1); });
export const phoenixWings = wings("back.phoenix-wings", (put, glow) => {
  plumage(put, { long: "#e8842e", tip: "#b52f34", short: "#f3b445", bone: "#ffe08a" });
  for (const [x, y, i] of [[1, 9, 0], [3, 6, 1], [0, 24, 1], [4, 31, 0], [8, 33, 1]] as const) glow(i ? "#ffd06a" : "#ff9a4a", x, y, i);
});
export const swallowtail = wings("back.butterfly-wings", (put, glow) => {
  put("#2b3a6e", [[21, 32], [16, 20], [8, 11], [2.4, 10], [0.8, 16], [2.6, 24], [8, 30.4], [15, 33.4]], { soft: true });
  put("#4f8fc4", [[19, 30.4], [14.6, 21.6], [8, 14], [4, 13.4], [3.4, 17.6], [5, 23], [9.4, 28], [15, 31]], { soft: true, cast: false, fade: { to: "#a7d8e6", from: 16, until: 34 } });
  put("#2b3a6e", [[21, 33], [14, 33], [7, 35], [5.4, 40], [8.4, 44], [9.6, 50], [12, 50.4], [12.6, 45], [17, 41]], { soft: true });
  put("#d58ab0", [[19.4, 34.6], [14, 35], [9, 36.6], [8.2, 39.6], [11, 42], [16, 39.4]], { soft: true, cast: false, fade: { to: "#f3c27a", from: 35, until: 45 } });
  put("#fbf0c8", ellipse(6.6, 17.6, 1.4, 1.4), { cast: false }); put("#fbf0c8", ellipse(6.4, 24, 1.1, 1.1), { cast: false });
  glow("#e6f6ff", 3, 11, 0); glow("#ffe6c0", 8, 25, 1);
});
export const fairyWings = wings("back.fairy-wings", (put, glow) => {
  const leaf = (to: Point, w: number) => put("#a9dccb", feather([21, 32], to, w), { fade: { to: "#e9f6e2", from: Math.min(32, to[1]), until: Math.max(32, to[1]) } });
  leaf([2, 12], 4.2); leaf([3.6, 40], 3.2); leaf([1.2, 25], 3);
  put("#6fb09c", [[21, 32], [3, 13], [4, 12.6], [21, 31]], { cast: false }); put("#6fb09c", [[21, 32], [5, 39.4], [5, 38.4], [21, 31]], { cast: false });
  for (const [x, y, i] of [[1, 6, 0], [4, 10, 1], [0, 18, 1], [3, 28, 0]] as const) glow(i ? "#fff6c8" : "#d8fff0", x, y, i);
});
const membrane = (put: Put, skin: string, deep: string, bone: string) => {
  put(skin, [[21, 32], [16, 20], [8, 9.6], [1, 17], [2.4, 21.4], [0.8, 27], [5, 28], [5, 35], [9.6, 33.4], [11.4, 40.4], [15.6, 36.4], [20, 40]], { fade: { to: deep, from: 14, until: 40 } });
  for (const end of [[1, 27], [5, 35], [11.4, 40]] as Point[]) put(bone, [[8, 9.6], [9.4, 10.6], [end[0] + 0.9, end[1]], [end[0], end[1] - 0.6]], { cast: false });
  put(bone, [[22, 32], [17, 21.4], [9.4, 9], [6.6, 6], [6.4, 10.4], [14.6, 21.6], [20, 33.6]], { lift: 0.1 });
};
export const dragonWings = wings("back.dragon-wings", (put, glow) => { membrane(put, "#a63a3c", "#5a2438", "#d9a25a"); glow("#ffb070", 4, 3, 0); });
export const batWings = wings("back.bat-wings", (put) => {
  put("#5c4678", [[21, 33], [16, 23], [8, 15], [2.4, 21], [3.6, 24.6], [1.4, 31], [6.4, 30], [7, 37], [12, 34], [14.6, 39], [19, 37.4]], { fade: { to: "#b0527a", from: 22, until: 42 } });
  for (const [x, y] of [[1.8, 30.6], [7.2, 36.4], [14.6, 38.4]] as const) put("#2f2444", [[8, 15], [9.2, 15.4], [x + 0.9, y], [x, y - 0.6]], { cast: false });
  put("#8a72b0", [[22, 33], [16.4, 22.4], [8.8, 14], [7, 10.4], [6.8, 15.4], [15, 24.6], [20.4, 34]], { lift: 0.1 });
});
/** 여러 갈래로 펼친 여우 꼬리 */
export const foxTails = wings("back.fox-tails", (put, glow) => {
  const tail = (color: string, path: Point[], tip: Point[], lift: number) => { put(color, path, { soft: true, lift }); put("#fff4e2", tip, { soft: true, cast: false, lift: 0.1 }); };
  tail("#c9743a", [[23, 40], [16.4, 34], [11.4, 25], [10, 13], [13, 9.6], [16.4, 16], [18, 26], [24, 34]], [[10, 17], [9.8, 12.4], [13, 8.6], [16, 14.6], [15.6, 18], [13, 16]], -0.12);
  tail("#d98a44", [[23, 41], [14, 39.6], [5.6, 33.6], [1.6, 23], [3.4, 18], [8, 22], [12, 30], [22, 36]], [[1.6, 26], [1.4, 21], [3.6, 17], [7.6, 21], [8, 25], [5, 24.6]], 0);
  tail("#e39c50", [[23, 41], [15, 45.6], [7, 46], [1.4, 40.6], [2.4, 35.4], [8, 36.4], [15, 37.4], [22, 37.6]], [[4.4, 44.6], [1.2, 40.8], [2.4, 35], [6.4, 35.8], [7, 39.6], [5, 41]], 0.08);
  glow("#ffd9a0", 4, 4, 0); glow("#ffe9c8", 0, 13, 1);
});

/** 흰 털을 두른 대례 망토 */
export const royalMantle = back("back.royal-mantle", (b) => {
  cloak(b, "#8e2c3c", 51, "#e9b659");
  const side = b.facing === "side", fur = (points: Point[]) => b.shape("torso", "#f6efe2", points, { z: Z.neck + 1, soft: true });
  fur(side ? [[19.4, 28], [28.6, 28], [28.6, 32], [23, 33.6], [18.6, 32]] : [[15.6, 31.6], [20, 27.8], [28, 27.8], [32.4, 31.6], [28.6, 34], [24, 33], [19.4, 34]]);
  for (const [x, y] of side ? [[22, 30], [26, 31]] : [[17, 31], [20, 32], [27, 32], [30, 31], [24, 30]]) b.rect("torso", "#2f2838", x!, y!, 1, 1, Z.neck + 2);
  if (b.facing === "front") { b.dot("torso", "#e9b659", 15, 21, 2, 2, Z.neck + 3); b.dot("torso", "#fff0b8", 15, 21, 1, 1, Z.neck + 3); }
  if (b.facing === "back") for (const [x, y] of [[24, 40]] as const) { b.shape("torso", "#e9b659", [[x, y - 5], [x + 4, y], [x, y + 5], [x - 4, y]], { z: Z.cape + 1 }); b.shape("torso", "#8e2c3c", [[x, y - 2.4], [x + 2, y], [x, y + 2.4], [x - 2, y]], { z: Z.cape + 1, cast: false }); }
});
export const grandRibbon = wings("back.grand-ribbon", (put) => {
  put("#c4586e", [[23, 38], [15, 41], [10, 53], [14.6, 50.6], [18.4, 53.6], [24, 42]], { grain: "cloth", fade: { to: "#f0b4b8", from: 40, until: 56 } });
  put("#c4586e", [[24, 34], [15, 25], [6, 24.4], [4, 31], [6, 39], [14, 40.4], [24, 38]], { soft: true, grain: "cloth" });
  put("#8c3650", [[23, 34.6], [15, 30], [10, 31], [10, 35], [15, 37], [23, 37.4]], { soft: true, cast: false, grain: "cloth" });
  put("#e58a98", [[21.6, 33], [24, 32.6], [24, 40], [21.6, 39.4]]);
});
/** 등 뒤에 뜬 큰 초승달 */
export const crescentMoon = back("back.crescent-moon", (b) => {
  const side = b.facing === "side", cx = side ? 15 : 24, z = b.facing === "back" ? Z.cape : Z.behind, k = side ? 0.55 : 1;
  const arc = (r: number, x: number, y: number, from: number, to: number): Point[] => Array.from({ length: 25 }, (_, i) => { const a = ((from + ((to - from) * i) / 24) * Math.PI) / 180; return [x + r * k * Math.cos(a), y + r * Math.sin(a)] as const; });
  b.shape("float", "#f3d684", [...arc(21.6, cx, 24, -48, 228), ...arc(18.6, cx, 18.4, 212, -32)], { z, fade: { to: "#d99a4e", from: 24, until: 48 }, lift: 0.1 });
  for (const [x, y, beat] of side ? ([[4, 12, 0], [7, 29, 1]] as const) : ([[2, 8, 0], [29, 9, 1], [4, 30, 1], [28, 29, 0], [1, 20, 1], [30, 21, 0]] as const)) b.spark("float", beat ? "#fff6d0" : "#ffe08a", x, y, beat);
});
