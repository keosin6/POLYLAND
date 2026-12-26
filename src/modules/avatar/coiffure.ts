import { ball, braid, hair, HIGH, JAGGED, ONE_SIDE, PARTED, spikesOf, STRAIGHT, SWEPT, tail, tie } from "./hair";
import { ellipse, type Point } from "./shading";
import { Z, type Brush } from "./sprite";

// 화려한 머리. 끝으로 갈수록 색이 번지거나 장식을 꽂은 모양이다.
const GOLD = "#f2c868";
const blossom = (b: Brush, color: string, x: number, y: number, r = 2.6) => { b.shape("head", color, ellipse(x, y, r, r * 0.92), { z: Z.hair + 3 }); b.shape("head", "#fff0c0", ellipse(x, y, 0.9, 0.9), { z: Z.hair + 4, cast: false }); };
/** 소라처럼 말린 머리채. 마디마다 왼쪽과 오른쪽으로 번갈아 부푼다. */
const drill = (b: Brush, x: number, y: number, n: number, z: number) => { for (let i = 0; i < n; i++) b.shape("head", b.colors.hair, ellipse(x + (i % 2 ? 0.9 : -0.9), y + i * 3.5, 4 - i * 0.42, 2.5), { grain: "smooth", z: z + (n - i) * 0.01, lift: i % 2 ? -0.08 : 0.08 }); };

export const drillTails = hair("hair.drill-tails", {
  fringe: STRAIGHT, lock: 25, length: 25, volume: 0.4,
  extra(b) {
    if (b.facing === "side") { drill(b, 16, 17, 7, Z.hair + 1); b.shape("head", "#b8384a", [[16, 14], [11, 11], [11.4, 17]], { z: Z.hair + 3 }); b.shape("head", "#b8384a", [[16, 14], [21, 11], [20.6, 17]], { z: Z.hair + 3 }); return; }
    for (const [x, out] of [[10.4, -1], [37.6, 1]] as const) { drill(b, x, 17, 7, Z.hair - 1); const k = x - out * 3; b.shape("head", "#b8384a", [[k, 12.6], [k - 4.4, 9.4], [k - 4, 15.4]], { z: Z.hair + 3 }); b.shape("head", "#b8384a", [[k, 12.6], [k + 4.4, 9.4], [k + 4, 15.4]], { z: Z.hair + 3 }); }
  },
});
export const princessCut = hair("hair.hime", {
  fringe: STRAIGHT.map(([x, y]) => [x, y + 0.4] as const), lock: 29, length: 49, spread: 10.6, tips: 7, volume: 0.6, tip: "#8f5fa8",
  extra(b) { if (b.facing !== "back") { const x = b.facing === "front" ? 32 : 22; blossom(b, "#e58a98", x, 13); blossom(b, "#f6d9d4", x + 2.4, 16.4, 1.9); b.dot("head", "#c8434c", Math.round(x / 1.5) + 1, 12, 1, 5, Z.hair + 2); } },
});
export const auroraHair = hair("hair.aurora", {
  fringe: SWEPT, lock: 38, length: 50, spread: 12.4, wave: 1.2, tips: 6, volume: 0.9, tip: "#e07a9c",
  extra(b) { for (const [x, y, i] of b.facing === "side" ? ([[9, 20, 0], [12, 27, 1]] as const) : ([[8, 22, 0], [23, 26, 1], [9, 30, 1], [22, 16, 0]] as const)) b.spark("head", "#fff0d8", x, y, i); },
});
export const emberTips = hair("hair.ember-tips", { fringe: JAGGED, lock: 27, length: 31, spread: 9.6, tips: 5, volume: 1, tip: "#e8843a", spikes: spikesOf([15.4, 14, 10.4, 9, 3], [20, 9, 17.6, 2.6, 3.2], [26, 8.6, 28.6, 1.8, 3.2], [31.4, 11, 37, 6, 3], [33, 16.6, 38, 15, 2.6]) });
export const warriorTail = hair("hair.warrior-tail", {
  fringe: ONE_SIDE, lock: 26, length: 25, volume: 0.4, spikes: spikesOf([28, 9.6, 32, 6.6, 2]),
  extra(b) {
    if (b.facing === "front") { tail(b, [[29, 7, 1.8], [35, 5, 2.6], [39.6, 11, 3], [40.4, 22, 3], [38.6, 33, 2.2], [40.4, 41, 0.6]], { z: Z.behind }); b.shape("head", "#b8384a", [[27, 5], [31, 4], [31.6, 8.4], [27.6, 9]], { z: Z.hair + 2 }); }
    if (b.facing === "back") { tail(b, [[24, 6, 2.2], [24, 12, 3.8], [25.4, 24, 4.2], [23, 36, 3.2], [25, 46, 0.7]], { z: Z.hair + 1, ring: 9 }); tie(b, "#b8384a", 23, 7); b.shape("head", "#b8384a", [[22.6, 9], [17, 17], [19, 18.4], [24, 10.6]], { z: Z.hair + 3 }); }
    if (b.facing === "side") { tail(b, [[17, 7, 1.8], [11, 5.4, 2.8], [6, 12, 3.2], [5.4, 24, 3.2], [7.6, 36, 2.2], [5.4, 43, 0.6]], { z: Z.hair - 1 }); tie(b, "#b8384a", 16, 7); b.shape("head", "#b8384a", [[16, 9], [10, 15], [11.4, 17], [18, 11]], { z: Z.hair + 1 }); }
  },
});
export const pompadour = hair("hair.pompadour", {
  fringe: HIGH, lock: 21, length: 25.4, volume: 0.7, sideFringe: [[31, 16.6], [28, 15.6], [25.6, 17], [25, 19.6]],
  extra(b) {
    if (b.facing === "back") return;
    b.shape("head", b.colors.hair, b.facing === "side" ? [[19, 10], [24, 4.4], [32, 3.6], [37.4, 7.4], [37, 12], [32, 15], [25, 14.4]] : [[15.4, 15], [15, 8.4], [19, 3.6], [26, 2.4], [32.4, 5], [34, 10], [31.6, 14.6], [27, 15.6], [20, 14]], { grain: "hair", soft: true, ring: 4, lift: 0.08, z: Z.hair + 1 });
  },
});
export const knotLong = hair("hair.top-knot", {
  fringe: PARTED, lock: 33, length: 42, spread: 9.8, tips: 5, volume: 0.3,
  extra(b) {
    const x = b.facing === "side" ? 20 : 24;
    ball(b, x, 6, 3.9, { z: Z.hair + 1 });
    b.shape("head", "#d9a441", [[x - 3.8, 8.6], [x + 3.8, 8.6], [x + 3.4, 11], [x - 3.4, 11]], { z: Z.hair + 2 });
    b.shape("head", "#7fae9c", [[x - 9, 5], [x + 9, 7.4], [x + 9, 8.8], [x - 9, 6.4]], { z: Z.hair + 1.5 }); b.shape("head", "#f2c868", ellipse(x + 9, 8, 1.7, 1.7), { z: Z.hair + 2 });
  },
});
/** 쪽을 지고 비녀를 꽂은 머리 */
export const pinnedBun = hair("hair.binyeo", {
  fringe: [[33, 18.6], [30.4, 17.4], [27, 15.6], [24, 13.4], [21, 15.6], [17.6, 17.4], [15, 18.6]], lock: 22, length: 25, volume: 0, sideFringe: [[31.6, 17.6], [29, 16], [26, 17.6], [25, 20]],
  extra(b) {
    if (b.facing === "front") { ball(b, 13, 25, 2.9, { z: Z.hair - 1 }); b.shape("head", GOLD, [[8, 23.6], [16, 25], [16, 26.4], [8, 25.2]], { z: Z.hair }); b.shape("head", "#5fae92", ellipse(8, 24.4, 1.9, 1.9), { z: Z.hair + 1 }); blossom(b, "#d9566a", 24, 10.4, 2.2); }
    if (b.facing === "back") { ball(b, 24, 24, 5, { z: Z.hair + 1 }); b.shape("head", GOLD, [[14.6, 22.6], [33.4, 24.4], [33.4, 25.8], [14.6, 24]], { z: Z.hair + 2 }); b.shape("head", "#5fae92", ellipse(14.6, 23.2, 1.9, 1.9), { z: Z.hair + 3 }); b.shape("head", "#c8384c", [[22, 27], [26, 27], [26.6, 35], [21.4, 35]], { z: Z.hair + 1 }); }
    if (b.facing === "side") { ball(b, 15, 24.4, 3.8, { z: Z.hair + 1 }); b.shape("head", "#5fae92", ellipse(15.4, 24.4, 1.8, 1.8), { z: Z.hair + 3 }); b.shape("head", "#c8384c", [[13, 27.6], [16, 27.6], [16, 34], [12.6, 34]], { z: Z.hair }); }
  },
});
export const crownBraid = hair("hair.crown-braid", {
  fringe: SWEPT, lock: 32, length: 40, spread: 10.6, wave: 0.8, tips: 5, volume: 0.5, tip: "#f0c9a0",
  extra(b) {
    const spots: Point[] = b.facing === "side" ? [[14.6, 15.4], [17.6, 12.6], [21.4, 10.8], [25.4, 10.6], [29, 12.4]] : [[14.4, 16], [16.4, 12.4], [19.8, 10], [24, 9], [28.2, 10], [31.6, 12.4], [33.6, 16]];
    for (const [x, y] of spots) b.shape("head", b.colors.hair, ellipse(x, y, 2.5, 2), { z: Z.hair + 1, lift: 0.12 });
    spots.forEach(([x, y], i) => { if (i % 2) blossom(b, ["#f6ead6", "#f0b0c0", "#c0a4e4"][i % 3]!, x, y - 0.4, 1.8); });
  },
});
export const mermaidBraid = hair("hair.mermaid-braid", {
  fringe: ONE_SIDE, lock: 28, length: 27, volume: 0.6, tip: "#6fc0c0",
  extra(b) {
    const x = b.facing === "front" ? 32 : b.facing === "back" ? 24 : 19;
    braid(b, Array.from({ length: 7 }, (_, i) => [x + (i % 2 ? 0.6 : -0.6), 26 + i * 3.3] as const), Z.hair + (b.facing === "side" ? 0 : 1), "#5fa8b8");
    for (const [i, y] of [28, 34.6, 41.2].entries()) b.shape("head", i % 2 ? "#f6ead6" : "#f0b0a0", ellipse(x + 1.6, y, 1.5, 1.4), { z: Z.hair + 2 });
    if (b.facing === "front") { b.shape("head", "#f3d27a", ellipse(17.4, 13.6, 2.5, 2.3), { z: Z.hair + 2 }); b.dot("head", "#a8702f", 11, 9, 1, 1, Z.hair + 3); }
  },
});

// ---- 머리 상자에 더한 모양 ----
export const comet = hair("hair.comet-tail", {
  fringe: SWEPT, lock: 25, length: 25, volume: 0.5, tip: "#8fd0f8", spikes: spikesOf([20, 9, 17, 4.6, 2.6], [29, 9.6, 33, 6, 2.6]),
  extra(b) {
    const k = b.facing === "back" ? -1 : 1, path = ([[30, 8, 2.2], [40, 2, 4], [50, 8, 5], [55, 22, 4.6], [53, 37, 3.4], [58, 48, 0.8]] as const).map(([x, y, w]) => [b.facing === "side" ? 42 - x : 24 + (x - 24) * k, y, w] as const);
    tail(b, path, { z: Z.behind + 1, fade: { to: "#9fe0ff", from: 12, until: 48 } }); tie(b, "#f2c868", b.facing === "side" ? 16 : k > 0 ? 19 : 11, 6);
    for (const [i, [x, y]] of ([[44, 6], [54, 24], [55, 44]] as const).entries()) b.spark("head", "#f0fbff", Math.round((b.facing === "side" ? 42 - x : 24 + (x - 24) * k) / 1.5), Math.round(y / 1.5), i % 2 ? 1 : 0);
  },
});
export const lionMane = hair("hair.lion", { fringe: JAGGED, lock: 30, length: 38, spread: 14, tips: 8, wave: 0.8, volume: 2.4, tip: "#f2b04c", spikes: spikesOf([14, 18, 6, 16, 6], [15, 13, 8, 7, 6], [19, 10, 15, 2, 6], [24, 9, 24, -0.6, 6], [29, 10, 33, 2, 6], [33, 13, 40, 7, 6], [34, 18, 42, 16, 6]) });
export const starBuns = hair("hair.star-buns", { fringe: STRAIGHT, lock: 27, length: 40, spread: 10, tips: 6, volume: 0.6, tip: "#e88ac8", extra(b) { for (const x of b.facing === "side" ? [17] : [12, 36]) { ball(b, x, 7.6, 5, { z: Z.hair + 1 }); const [cx, cy] = [x, 7.6]; b.shape("head", "#f8d060", Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 1.5 : 3.6; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const; }), { z: Z.hair + 3 }); } } });
export const waterfall = hair("hair.waterfall", { fringe: PARTED, lock: 40, length: 57, spread: 12.6, tips: 8, wave: 0.5, volume: 0.8, tip: "#7fe0e0", extra(b) { for (const [x, y, i] of b.facing === "back" ? ([[11, 22, 0], [18, 27, 1], [14, 33, 0]] as const) : ([[8, 27, 0], [23, 31, 1], [9, 35, 1]] as const)) b.spark("head", "#e4ffff", x, y, i); } });
export const twinBraids = hair("hair.twin-braids", {
  fringe: SWEPT, lock: 25, length: 25, volume: 0.5,
  extra(b) { for (const [x, k] of b.facing === "side" ? ([[17, -0.3]] as const) : ([[12, -0.9], [36, 0.9]] as const)) { braid(b, Array.from({ length: 8 }, (_, i) => [x + k * i * 0.8 + (i % 2 ? 0.8 : -0.8), 23 + i * 3.4] as const), b.facing === "back" ? Z.hair + 1 : Z.hair - 1, "#d8485c"); blossom(b, "#f4b0c0", x, 21.6, 2.4); blossom(b, "#fff0e0", x + k * 6, 48, 1.8); } },
});
export const undercut = hair("hair.undercut", { fringe: ONE_SIDE, lock: 19, length: 23, volume: 0.9, tip: "#e84a5c", sideFringe: [[33, 21], [30, 23], [27, 19.6], [25, 19]], spikes: spikesOf([19, 10, 17, 4.6, 5], [25, 8.6, 26, 2.6, 6], [30, 10, 33, 5, 5]) });
export const featherCut = hair("hair.feather-cut", { fringe: SWEPT, lock: 30, length: 33, spread: 12, tips: 6, wave: 1, volume: 1.2, tip: "#f0dcc0", spikes: spikesOf([13, 22, 6, 25, 3], [35, 22, 42, 25, 3], [14, 27, 8, 32, 3], [34, 27, 40, 32, 3]) });
export const frostPony = hair("hair.frost-ponytail", {
  fringe: ONE_SIDE, lock: 29, length: 26, volume: 0.6, tip: "#e4f4ff",
  extra(b) {
    if (b.facing === "front") for (const k of [1]) tail(b, [[24, 4, 3], [24 + 14 * k, 0, 4], [24 + 21 * k, 12, 5], [24 + 20 * k, 30, 4.4], [24 + 23 * k, 46, 0.8]], { z: Z.behind, fade: { to: "#f0faff", from: 10, until: 46 } });
    if (b.facing === "back") tail(b, [[24, 4, 3], [24, 14, 6], [26, 30, 6.4], [22, 46, 4], [25, 57, 0.8]], { z: Z.hair + 1, fade: { to: "#f0faff", from: 14, until: 54 } });
    if (b.facing === "side") tail(b, [[18, 5, 2.6], [8, 2, 4.4], [1, 14, 5], [2, 32, 4.4], [-2, 48, 0.8]], { z: Z.hair - 1, fade: { to: "#f0faff", from: 12, until: 46 } });
    const x = b.facing === "side" ? 18 : 24; b.shape("head", "#6fb8f0", [[x - 5, 8.6], [x - 3, 2], [x, 6], [x + 3, 2], [x + 5, 8.6]], { z: Z.hair + 3, lift: 0.2 });
  },
});
