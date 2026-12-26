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
