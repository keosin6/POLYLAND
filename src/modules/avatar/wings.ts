import { cloak } from "./outfits";
import { ellipse, type Point, type Ramp } from "./shading";
import { Z, type DrawnPart, type Paint } from "./sprite";

/**
 * 등에 다는 것. 왼쪽 날개 하나만 그리면 앞, 뒤, 옆모습이 모두 만들어지고 장면마다 조금씩 접었다 편다.
 * 좌표는 점 단위로 (가운데에서 바깥으로 떨어진 거리, 바닥에서의 높이)다. 바깥으로 32, 위로 55까지 쓸 수 있다.
 */
export type Put = (color: string | Ramp, points: readonly Point[], paint?: Paint) => void;
const FLAP = [0, -5, 6, 0, -5, 0];
const ROOT: Point = [3, 18];
const rotate = ([x, y]: Point, [cx, cy]: Point, deg: number): Point => { const a = (deg * Math.PI) / 180, dx = x - cx, dy = y - cy; return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]; };

export const back = (id: string, draw: DrawnPart["draw"], moves = false): DrawnPart => ({ id, slot: "back", moves, draw });
/** 가장 넓게 편 날개도 그림 칸 안에 들어오게 하는 비율 */
const REACH = 0.93;
export const wings = (id: string, draw: (put: Put) => void, flap = 1): DrawnPart => back(id, (b) => {
  const swing = FLAP[b.frame]! * flap, high = (v: number) => (37 - v) * 1.5;
  const pass = (at: (u: number, v: number) => Point, z: number, lift: number) => draw((color, points, paint = {}) =>
    b.shape("float", color, points.map((p) => { const [u, v] = rotate(p, ROOT, swing), [x, y] = at(u, v); return [24 + (x * 1.5 - 24) * REACH, high(y)] as const; }), { ...paint, z, lift: (paint.lift ?? 0) + lift, fade: paint.fade && { ...paint.fade, from: high(paint.fade.from), until: high(paint.fade.until) } }));
  if (b.facing === "side") {
    pass((u, v) => [13 - u * 0.62, v + 2], Z.behind, -0.4);
    pass((u, v) => [12 - u * 0.74, v], Z.arm + 1, 0);
  } else {
    const z = b.facing === "back" ? Z.cape : Z.behind, lift = b.facing === "back" ? 0.05 : -0.04;
    pass((u, v) => [16 - u, v], z, lift);
    pass((u, v) => [16 + u, v], z, lift - 0.1);
  }
}, flap > 0);

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const along = (path: readonly Point[], k: number): Point => { const at = k * (path.length - 1), i = Math.min(path.length - 2, Math.floor(at)), [a, b] = [path[i]!, path[i + 1]!]; return [mix(a[0], b[0], at - i), mix(a[1], b[1], at - i)]; };
/** 깃털 하나. 뿌리에서 부풀었다가 둥근 끝으로 모인다. */
export const feather = ([x, y]: Point, deg: number, length: number, w: number, curl = 0): Point[] => {
  const a = (deg * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), at = (t: number, k: number): Point => [x + dx * length * t - dy * (w * k + curl * t * t), y + dy * length * t + dx * (w * k + curl * t * t)];
  return [at(0, 0.6), at(0.35, 1), at(0.72, 1), at(0.92, 0.6), at(1, 0), at(0.92, -0.6), at(0.72, -1), at(0.35, -1), at(0, -0.6)];
};
interface Plume { long: string; tip: string; mid: string; short: string; bone: string; sharp?: boolean }
const ARM: readonly Point[] = [[3, 18], [6.6, 28], [11, 34.6], [15.6, 38]];
/** 새의 날개. 긴 깃, 가운데 깃, 짧은 깃을 기왓장처럼 겹치고 날개뼈로 마무리한다. */
export const plumage = (put: Put, c: Plume, arm = ARM, reach = 1) => {
  const row = (n: number, color: string, long: readonly [number, number], w: number, from: number, to: number, paint: (i: number) => Paint) => {
    for (let i = 0; i < n; i++) { const k = i / (n - 1); put(color, feather(along(arm, 0.08 + k * 0.92), mix(from, to, k ** 0.9), mix(long[0], long[1], Math.sin(k * 1.9)) * reach, w * (c.sharp ? 0.85 : 1), -1.2), paint(i)); }
  };
  row(9, c.long, [13, 17], 2, -98, 42, (i) => ({ fade: { to: c.tip, from: 14 + i * 2.6, until: 2 + i * 3.6 }, lift: i % 2 ? 0.1 : -0.08 }));
  row(7, c.mid, [8, 11], 1.9, -94, 30, (i) => ({ lift: i % 2 ? 0.12 : 0 }));
  row(6, c.short, [4.6, 6.4], 1.8, -88, 14, () => ({ lift: 0.12 }));
  const [a, b, d, e] = arm as [Point, Point, Point, Point];
  put(c.bone, [[a[0], a[1] - 2], [a[0] - 0.6, a[1] + 2], [b[0] - 1.6, b[1] + 1.8], [d[0] - 1, d[1] + 2.2], [e[0] + 1, e[1] + 2], [e[0] + 2.2, e[1] - 0.6], [d[0] + 0.4, d[1] - 1.2], [b[0] + 1, b[1] - 1.8]], { soft: true, lift: 0.2 });
};
export const angelWings = wings("back.angel-wings", (put) => plumage(put, { long: "#f6efe2", tip: "#e9c694", mid: "#fbf6ec", short: "#fffaf0", bone: "#fffdf6" }));
export const ravenWings = wings("back.raven-wings", (put) => plumage(put, { long: "#3a3555", tip: "#7f52a6", mid: "#4a4470", short: "#5a5284", bone: "#6c639a", sharp: true }));
export const phoenixWings = wings("back.phoenix-wings", (put) => plumage(put, { long: "#e8742c", tip: "#a82a38", mid: "#f39a38", short: "#fbc552", bone: "#ffe596", sharp: true }));
/** 큰 날개 위아래로 작은 날개가 하나씩 더 있다. */
export const seraphWings = wings("back.seraph-wings", (put) => {
  plumage(put, { long: "#efd9a4", tip: "#d99a54", mid: "#f6e6bc", short: "#fbf0d2", bone: "#f0c766" }, [[3, 15], [7, 15], [11, 13], [14, 10]], 0.62);
  plumage(put, { long: "#f8efdc", tip: "#ecc078", mid: "#fdf7ea", short: "#fffcf4", bone: "#f3cd70" }, [[3, 19], [9, 25], [15, 28], [20, 28]], 0.86);
  plumage(put, { long: "#fbf4e6", tip: "#f0c878", mid: "#fffaf0", short: "#fffdf8", bone: "#f8d987" }, [[3, 22], [6, 33], [10, 40], [14, 43]], 0.68);
}, 0.8);

export const web = (put: Put, skin: string, deep: string, bone: string, claw: string, tips: readonly Point[], elbow: Point) => {
  // 손가락뼈 사이마다 막을 따로 그려 팽팽하게 늘어진 느낌을 낸다.
  for (let i = 0; i < tips.length - 1; i++) { const [a, b] = [tips[i]!, tips[i + 1]!], sag: Point = [mix((a[0] + b[0]) / 2, elbow[0], 0.24), mix((a[1] + b[1]) / 2, elbow[1], 0.24)]; put(skin, [elbow, a, sag, b, ...(i === tips.length - 2 ? [ROOT] : [])], { lift: i % 2 ? 0.08 : -0.1, fade: { to: deep, from: elbow[1] - 3, until: b[1] - 2 } }); }
  for (const [x, y] of tips.slice(0, -1)) { const dx = x - elbow[0], dy = y - elbow[1], d = Math.hypot(dx, dy); put(bone, [[elbow[0] - (dy / d) * 0.9, elbow[1] + (dx / d) * 0.9], [x, y], [elbow[0] + (dy / d) * 0.9, elbow[1] - (dx / d) * 0.9]], { cast: false, lift: 0.1 }); }
  put(bone, [[2.4, 15.6], [2.4, 20], [elbow[0] - 2, elbow[1] + 0.4], [elbow[0] + 0.6, elbow[1] + 1.6], [elbow[0] + 1.4, elbow[1] - 1], [5, 16.4]], { lift: 0.15 });
  put(claw, [[elbow[0] - 1.6, elbow[1]], [elbow[0] - 0.4, elbow[1] + 5.6], [elbow[0] + 1.6, elbow[1] + 0.4]], { lift: 0.2 });
};
export const dragonWings = wings("back.dragon-wings", (put) => web(put, "#b8413e", "#5c2138", "#e0a45a", "#fbe6b8", [[31, 41], [31.4, 29], [27, 17], [18, 9.6], [6, 9]], [14, 40]));
export const batWings = wings("back.bat-wings", (put) => web(put, "#6b5090", "#b85a86", "#9a83c4", "#f0e4ff", [[24, 33], [24.6, 24], [19.4, 14.6], [6, 11]], [12, 32]));
export const demonWings = wings("back.demon-wings", (put) => {
  web(put, "#4a2a5e", "#a8305c", "#241a34", "#e8d4b0", [[31.4, 47], [31.6, 34], [29, 21], [21, 10], [11, 5], [5, 9]], [13, 44]);
  for (const [x, y] of [[8, 30], [10.4, 36]] as const) put("#e8d4b0", [[x, y], [x - 4, y + 2.6], [x + 0.8, y + 2.4]], { lift: 0.1 });
});
export const swallowtail = wings("back.butterfly-wings", (put) => {
  const rim = "#26346a";
  put(rim, [[4, 17], [6, 9], [12, 4], [15, 6], [14.4, 0.6], [17.6, 0], [18.6, 6.6], [22.6, 11], [22, 17], [14, 20]], { soft: true });
  put("#d5779f", [[6, 16], [8, 10], [12.6, 6.6], [17.4, 8.6], [20, 12.4], [19, 16], [13, 18]], { soft: true, cast: false, fade: { to: "#f6c67e", from: 14, until: 5 } });
  put(rim, [[3, 18], [8, 30], [18, 40.6], [28, 43], [31, 37], [29, 27], [22, 19], [12, 16.6]], { soft: true });
  put("#4a90cf", [[5.4, 19.6], [10, 29.4], [18.6, 37.8], [26, 39.6], [28, 35.4], [26, 28], [20.6, 21.4], [12, 18.8]], { soft: true, cast: false, fade: { to: "#a4e0ea", from: 36, until: 20 } });
  for (const [x, y, u, v] of [[9.4, 28, 25, 38], [10, 24, 27, 32], [11, 21, 24, 24.6]] as const) put(rim, [[5, 19.6], [x, y], [u, v], [x + 0.8, y - 1]], { cast: false });
  for (const [x, y, r] of [[28.4, 39.4, 1.3], [29, 34, 1.2], [27.4, 28.8, 1.1], [24.4, 24, 1], [20.4, 9.6, 1], [15.6, 5.4, 1]] as const) put("#fff3cc", ellipse(x, y, r, r), { cast: false });
  put("#f6c67e", ellipse(13, 11.6, 2, 2), { cast: false }); put(rim, ellipse(13, 11.6, 0.9, 0.9), { cast: false });
});
export const fairyWings = wings("back.fairy-wings", (put) => {
  const leaf = (deg: number, length: number, w: number) => { put("#9fe0cc", feather([3, 19], deg, length, w, 1.4), { fade: { to: "#eefbe4", from: 19, until: 19 + Math.sin((deg * Math.PI) / 180) * length } }); put("#5fae9c", feather([4, 19], deg, length * 0.86, 0.6, 1.2), { cast: false }); for (const k of [0.45, 0.7]) { const a = (deg * Math.PI) / 180, x = 3 + Math.cos(a) * length * k, y = 19 + Math.sin(a) * length * k; put("#ffffff", ellipse(x - 1, y + 1.4, 0.8, 0.8), { cast: false }); } };
  leaf(-46, 20, 3.4); leaf(-8, 23, 3.8); leaf(48, 30, 5.2);
});
export const crystalWings = wings("back.crystal-wings", (put) => {
  const shard = (deg: number, length: number, w: number, from: Point, i: number) => {
    const a = (deg * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), at = (t: number, k: number): Point => [from[0] + dx * length * t - dy * w * k, from[1] + dy * length * t + dx * w * k];
    put(i % 2 ? "#6fb4ec" : "#8a9cf0", [at(0, 0), at(0.6, 1), at(1, 0), at(0.6, -1)], { fade: { to: "#dcd0ff", from: from[1], until: at(1, 0)[1] } });
    put("#f2fbff", [at(0.05, 0.05), at(0.6, 0.95), at(1, 0), at(0.6, 0.3)], { cast: false, lift: 0.3 });
  };
  ([[-84, 15, 2], [-58, 18, 2.2], [-32, 21, 2.4], [-8, 24, 2.6], [16, 27, 2.8], [38, 29, 2.8], [60, 27, 2.4]] as const).forEach(([deg, length, w], i) => shard(deg, length, w, [4 + i * 0.7, 17 + i * 1.3], i));
  put("#f3d684", ellipse(6, 20, 2.2, 2.6), { lift: 0.2 });
}, 0.6);
/** 톱니와 놋쇠 깃으로 만든 기계 날개 */
export const clockworkWings = wings("back.clockwork-wings", (put) => {
  for (let i = 0; i < 7; i++) { const deg = -92 + i * 20, from = along(ARM, 0.15 + i * 0.14); put(i % 2 ? "#c98f42" : "#a86f38", feather(from, deg, 12 + i * 1.3, 1.9), { lift: 0.06 }); const a = (deg * Math.PI) / 180; put("#f6dc94", ellipse(from[0] + Math.cos(a) * (9 + i), from[1] + Math.sin(a) * (9 + i), 0.9, 0.9), { cast: false }); }
  put("#7f8699", [[2, 16], [2, 20], [8, 29.6], [15, 35.6], [22.6, 38], [23, 35], [16, 32], [9.6, 26.4]], { lift: 0.1 });
  const gear = (x: number, y: number, r: number, c: string) => { put(c, Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, q = i % 3 ? r : r * 1.3; return [x + Math.cos(a) * q, y + Math.sin(a) * q] as const; }), { lift: 0.12 }); put("#4a3328", ellipse(x, y, r * 0.36, r * 0.36), { cast: false }); };
  gear(9, 27.4, 4, "#e0aa4c"); gear(16.4, 33.6, 3, "#d08e3e"); gear(22, 36.6, 2.2, "#f0c868");
}, 0.7);
/** 여러 갈래로 펼친 여우 꼬리 */
export const foxTails = wings("back.fox-tails", (put) => {
  const tail = (color: string, deg: number, length: number, w: number, curl: number, lift: number) => {
    const a = (deg * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), at = (t: number, k: number): Point => [2 + dx * length * t - dy * (w * k + curl * t * t), 12 + dy * length * t + dx * (w * k + curl * t * t)];
    put(color, [at(0, 0.3), at(0.3, 0.8), at(0.62, 1.1), at(0.86, 0.8), at(1.02, 0), at(0.86, -0.8), at(0.62, -1.1), at(0.3, -0.8), at(0, -0.3)], { soft: true, lift, grain: "hair" });
    put("#fff6e8", [at(0.7, 1), at(0.76, 0.3), at(0.7, -0.3), at(0.74, -1), at(0.88, -0.75), at(1.02, 0), at(0.88, 0.75)], { cast: false, lift: 0.16 });
  };
  tail("#b8622e", 74, 36, 3.6, 5, -0.12); tail("#cc7836", 47, 34, 4, 6, -0.04); tail("#dc8c42", 18, 30, 4.2, 7, 0.04); tail("#ea9f50", -14, 26, 4, 8, 0.1);
}, 0.7);
export const cursedChains = wings("back.cursed-chains", (put) => {
  const chain = (path: readonly Point[], n: number) => { for (let i = 0; i < n; i++) { const [x, y] = along(path, i / (n - 1)); put(i % 2 ? "#8a93a8" : "#6a7288", i % 2 ? ellipse(x, y, 1, 1.7) : ellipse(x, y, 1.9, 1.2), { lift: 0.08 }); } const [x, y] = path.at(-1)!; put("#c4ccd8", [[x - 2.6, y], [x, y + 3], [x + 2.6, y], [x, y - 4.6]], { lift: 0.15 }); put("#58d0a0", ellipse(x, y, 0.9, 0.9), { cast: false }); };
  chain([[3, 20], [10, 36], [20, 42], [29, 38]], 13); chain([[3, 18], [12, 24], [22, 23], [29, 16]], 12); chain([[3, 15], [10, 10], [17, 11], [23, 5]], 10);
}, 0.9);
/** 머리 뒤로 둥글게 떠오른 비단 띠. 빛은 효과가 그린다. */
export const auroraRibbon = wings("back.aurora-ribbon", (put) => {
  const band = (path: readonly Point[], w: number, color: string, to: string, from: number, until: number) => put(color, [...path.map(([x, y], i) => [x, y + w * (i === path.length - 1 ? 0.3 : 1)] as const), ...[...path].reverse().map(([x, y], i) => [x, y - w * (i ? 1 : 0.3)] as const)], { soft: true, fade: { to, from, until }, grain: "cloth" });
  band([[14, 9], [20, 12], [25, 7], [29, 2]], 1.8, "#6f8cf0", "#c08af0", 12, 2);
  band([[-1, 46], [8, 45], [16, 39], [19, 30], [15, 21], [10, 14], [14, 9]], 2, "#7fe0c4", "#6f9cf0", 44, 14);
  band([[18, 34], [24, 38], [29, 34], [31, 27]], 1.5, "#8fe4d0", "#b48af0", 38, 27);
}, 0.8);

/** 흰 털을 두른 대례 망토. 어깨 밖으로 넓게 퍼진다. */
export const royalMantle = back("back.royal-mantle", (b) => {
  const side = b.facing === "side", rear = b.facing === "back", z = rear ? Z.cape : Z.behind;
  const drape: Point[] = side ? [[19, 28], [11, 38], [5, 50], [2, 57], [20, 57], [25, 44], [25, 30]] : [[16, 28], [9, 38], [4, 50], [1, 57], [47, 57], [44, 50], [39, 38], [32, 28]];
  b.shape("torso", "#9c2c40", drape, { z, grain: "cloth", fade: { to: "#5c1c3c", from: 40, until: 62 } });
  b.shape("torso", "#f6efe2", side ? [[2.6, 54.6], [1, 58], [20, 58], [20.6, 54.6]] : [[2, 54.6], [0, 58], [48, 58], [46, 54.6]], { z: z + 1, cast: false });
  for (let x = side ? 4 : 3; x < (side ? 20 : 46); x += 5) b.rect("torso", "#2f2838", x, 56, 1, 1, z + 2);
  if (!rear) cloak(b, "#8e2c3c", 40, "#e9b659");
  const fur = (points: Point[]) => b.shape("torso", "#f6efe2", points, { z: Z.neck + 1, soft: true });
  fur(side ? [[17, 28], [28.6, 27.6], [29, 33], [23, 35], [16, 34]] : [[12, 33], [18, 27.4], [30, 27.4], [36, 33], [30, 36], [24, 34.4], [18, 36]]);
  for (const [x, y] of side ? [[19, 31], [23, 33], [26, 30]] : [[15, 32], [19, 34], [28, 34], [32, 32], [24, 31]]) b.rect("torso", "#2f2838", x!, y!, 1, 1, Z.neck + 2);
  if (b.facing === "front") { b.dot("torso", "#d99a3c", 14, 22, 4, 3, Z.neck + 3); b.dot("torso", "#c8384c", 15, 22, 2, 2, Z.neck + 3); b.dot("torso", "#ffd8d0", 15, 22, 1, 1, Z.neck + 3); }
  if (rear) for (const [c, r] of [["#e9b659", 6.4], ["#9c2c40", 4.4], ["#f3d684", 2.4]] as const) b.shape("torso", c, [[24, 44 - r], [24 + r, 44], [24, 44 + r], [24 - r, 44]], { z: Z.cape + 3, cast: c === "#e9b659" });
});
export const grandRibbon = wings("back.grand-ribbon", (put) => {
  put("#c4506a", [[1, 14], [6, 12], [14, 0.6], [9.6, 2.4], [7, 0], [1, 9]], { grain: "cloth", fade: { to: "#f0a8b4", from: 10, until: 0 } });
  put("#c4506a", [[1, 18], [8, 28], [18, 30], [22, 25], [21, 16], [13, 11.6], [1, 14]], { soft: true, grain: "cloth", fade: { to: "#e88a9c", from: 16, until: 30 } });
  put("#8a2f4c", [[2, 17], [9, 21.6], [15.6, 21], [15, 17], [9, 15], [2, 15]], { soft: true, cast: false });
  for (const [u, v] of [[18, 27], [20, 21], [18, 16]] as const) put("#fff0ea", ellipse(u, v, 0.9, 0.9), { cast: false });
  put("#f0a8b4", [[-1, 19], [2.6, 19.4], [2.6, 12.6], [-1, 13]], { lift: 0.1 }); put("#f6d27a", ellipse(0, 16, 1.5, 1.5), { lift: 0.2 });
}, 0.5);

export const wheel = (id: string, draw: (put: (color: string, points: readonly Point[], paint?: Paint) => void, side: boolean) => void): DrawnPart => back(id, (b) => {
  const side = b.facing === "side", z = b.facing === "back" ? Z.cape : Z.behind, k = side ? 0.42 : 1, cx = side ? 9 : 16;
  draw((color, points, paint) => b.shape("float", color, points.map(([u, v]) => [(cx + u * k) * 1.5, (37 - v) * 1.5] as const), { z, ...paint, fade: paint?.fade && { ...paint.fade, from: (37 - paint.fade.from) * 1.5, until: (37 - paint.fade.until) * 1.5 } }), side);
});
export const arc = (r: number, x: number, y: number, from: number, to: number, n = 32): Point[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)] as const; });
/** 등 뒤에 뜬 큰 초승달 */
export const crescentMoon = wheel("back.crescent-moon", (put) => {
  put("#f3d076", [...arc(24, 0, 27, 52, -232), ...arc(20.6, 0, 33, -216, 36)], { fade: { to: "#c98444", from: 24, until: 2 }, lift: 0.12 });
  for (const [u, v, r] of [[-13, 9.4, 1.6], [9, 6.6, 1.3], [17, 13, 1.1], [-19.4, 18, 1]] as const) put("#d99a4e", ellipse(u, v, r, r), { cast: false });
  for (const [u, v] of [[-14, 46], [14.6, 45.6]] as const) { put("#c98444", [[u - 0.6, v], [u + 0.6, v], [u + 0.6, v - 7], [u - 0.6, v - 7]], { cast: false }); put("#fff0b8", arc(2.6, u, v - 8.6, 90, 450, 10).map(([x, y], i) => [u + (x - u) * (i % 2 ? 0.5 : 1), v - 8.6 + (y - v + 8.6) * (i % 2 ? 0.5 : 1)] as const), { lift: 0.2 }); }
});
/** 햇살 모양의 황금 바퀴 */
export const sunWheel = wheel("back.sun-wheel", (put) => {
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 360, long = i % 2 ? 23.4 : 27; put(i % 2 ? "#d98a34" : "#f0b848", [...arc(17, 0, 28, a - 7, a + 7, 2), ...arc(long, 0, 28, a, a, 1)], { lift: 0.08 }); }
  put("#e9ae44", [...arc(18.6, 0, 28, 0, 360), ...arc(14.6, 0, 28, 360, 0)], { lift: 0.1 });
  put("#a85a30", [...arc(16.9, 0, 28, 0, 360), ...arc(16.1, 0, 28, 360, 0)], { cast: false });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; put(i % 2 ? "#d0485a" : "#58a0c8", ellipse(Math.cos(a) * 16.5, 28 + Math.sin(a) * 16.5, 1.4, 1.4), { lift: 0.2 }); }
});
/** 등 뒤에 겹겹이 핀 연꽃 */
export const lotusThrone = wheel("back.lotus-throne", (put) => {
  const petal = (deg: number, length: number, w: number, color: string) => put(color, feather([0, 16], deg, length, w), { fade: { to: "#fff0f0", from: 16 + Math.sin((deg * Math.PI) / 180) * length, until: 14 } });
  for (const d of [4, 32, 61, 90, 119, 148, 176]) petal(d, 27, 5.2, "#d85f8c"); for (const d of [18, 46, 76, 104, 134, 162]) petal(d, 22, 4.6, "#ec88a8"); for (const d of [-14, 194]) petal(d, 21, 4.2, "#c84c7c");
  for (const d of [4, 32, 61, 90, 119, 148, 176]) { const a = (d * Math.PI) / 180; put("#f8d680", ellipse(Math.cos(a) * 26, 16 + Math.sin(a) * 26, 1.1, 1.1), { cast: false }); }
});
