import { createRandom } from "@/games/sdk/rng";
import { sky, type Rect } from "./paint";

// 표정과 풍경 상자의 배경. 캐릭터는 가운데(x 20~44)에 선다.
const W = 64;
const disc = (rect: Rect, c: string, x: number, y: number, r: number) => { for (let j = -r; j <= r; j++) { const h = Math.floor(Math.sqrt(r * r + r * 0.6 - j * j)); if (h > 0) rect(c, x - h, y + j, h * 2, 1); } };
/** 위가 뾰족한 산이나 나무 */
const peak = (rect: Rect, x: number, y: number, h: number, slope: number, body: string, light: string) => { for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round(j * slope)); rect(body, x - w, y + j, w * 2, 1); rect(light, x - w, y + j, Math.max(1, Math.round(w * 0.6)), 1); } };
const scatter = (rect: Rect, seed: string, n: number, colors: readonly string[], y: number, h: number, w = 1, t = 1) => { const r = createRandom(seed); for (let i = 0; i < n; i++) rect(colors[i % colors.length]!, r.int(W), y + r.int(h), w, t); };
const ground = (rect: Rect, y: number, body: string, edge: string, marks: readonly string[], seed: string) => { rect(body, 0, y, W, 56 - y); rect(edge, 0, y, W, 1); scatter(rect, seed, 22, marks, y + 2, 53 - y, 4); };

function seaPalace(rect: Rect) {
  sky(rect, ["#b8ecec", "#74c4d8", "#4494c0", "#3068a0", "#284c84"], 48);
  for (const [x, w] of [[6, 5], [22, 8], [42, 6], [54, 4]] as const) for (let y = 0; y < 36; y++) if ((y + x) % 2) rect("#a8e4ec", x + Math.floor(y / 5), y, w - Math.floor(y / 12), 1);
  for (const [x, y, w, h] of [[8, 22, 12, 24], [44, 22, 12, 24], [20, 28, 24, 18]] as const) { rect("#e8d8e8", x, y, w, h); rect("#fff4f4", x, y, 2, h); rect("#a898c4", x + w - 2, y, 2, h); }
  for (const [x, y, r] of [[14, 20, 7], [50, 20, 7], [32, 25, 10]] as const) { for (let j = -r; j <= 0; j++) { const h = Math.floor(Math.sqrt(r * r - j * j)); rect("#e88ca8", x - h, y + j, h * 2, 1); rect("#ffc0cc", x - h, y + j, Math.max(1, Math.floor(h * 0.7)), 1); } rect("#f8d878", x - 1, y - r - 4, 2, 4); rect("#f8d878", x - r, y, r * 2, 1); }
  for (const x of [12, 48]) { rect("#4c6cac", x, 28, 4, 7); rect("#ffe8a8", x + 1, 29, 2, 6); } rect("#4c6cac", 27, 34, 10, 12); rect("#ffe8a8", 28, 35, 8, 11);
  ground(rect, 46, "#e0c8a0", "#fff0cc", ["#c8a880", "#f4e0b8"], "sand");
  for (const [x, h, c, l] of [[3, 16, "#e0586c", "#f89ca0"], [59, 18, "#8c5cc8", "#c8a0f0"], [22, 7, "#f0944c", "#f8c888"], [44, 6, "#e0586c", "#f89ca0"]] as const) { rect(c, x, 50 - h, 2, h); rect(l, x, 50 - h, 1, h); rect(c, x - 3, Math.round(50 - h * 0.7), 3, 2); rect(c, x - 3, Math.round(50 - h), 2, Math.round(h * 0.4)); rect(c, x + 2, Math.round(50 - h * 0.5), 3, 2); rect(l, x + 4, Math.round(50 - h * 0.8), 1, Math.round(h * 0.4)); }
  for (const [x, y, c] of [[25, 10, "#f8c850"], [30, 14, "#f8c850"], [47, 8, "#f08c5c"], [8, 11, "#f4f4ff"]] as const) { rect(c, x, y, 4, 2); rect(c, x + 4, y - 1, 1, 4); rect("#1c2c50", x, y, 1, 1); } scatter(rect, "bubble", 16, ["#e8ffff"], 2, 40);
}
function starDeck(rect: Rect) {
  sky(rect, ["#141430", "#1c1c44", "#2c2860", "#443478"], 44); scatter(rect, "deck", 70, ["#ffffff", "#a8b4f0", "#ffe8b0", "#7c84c8"], 1, 42);
  for (let i = 0; i < 60; i++) rect(i % 3 ? "#5c4494" : "#8c5cac", (i * 11) % 60, 6 + Math.round(8 * Math.sin(i / 5)) + (i % 7), 5, 1);
  disc(rect, "#d88c5c", 16, 19, 11); for (const [y, c] of [[12, "#f0b880"], [16, "#b8644c"], [20, "#f4d0a0"], [24, "#b8644c"]] as const) { const h = Math.floor(Math.sqrt(121 - (y - 19) ** 2)); rect(c, 16 - h, y, h * 2, 2); } for (let x = -18; x <= 18; x++) if (Math.abs(x) > 9 || x % 40 === 0) rect(x % 2 ? "#f8e0b0" : "#c8a080", 16 + x, 19 - Math.round(x * 0.3), 1, 2); for (let x = -10; x <= 10; x++) rect("#f8e0b0", 16 + x, 21 - Math.round(x * 0.3), 1, 1);
  disc(rect, "#8cc8d8", 53, 10, 5); disc(rect, "#d0f0f0", 51, 9, 2);
  for (const x of [0, 31, 62]) { rect("#6c7498", x, 0, 2, 44); rect("#b0b8d8", x, 0, 1, 44); } rect("#6c7498", 0, 0, W, 3); rect("#b0b8d8", 0, 2, W, 1);
  rect("#484c74", 0, 40, W, 6); rect("#9ca4cc", 0, 40, W, 1); for (let x = 3; x < 62; x += 5) rect(["#f07c6c", "#70d8c0", "#f8d470"][x % 3]!, x, 42, 2, 1); for (const x of [4, 48]) { rect("#2c3054", x, 34, 12, 7); rect("#58c0d8", x + 1, 35, 10, 5); rect("#c8f8ff", x + 2, 36, 4, 1); rect("#c8f8ff", x + 2, 38, 7, 1); }
  rect("#383c60", 0, 46, W, 10); rect("#6c7498", 0, 46, W, 1); for (let x = 0; x < W; x += 9) rect("#282c4c", x, 47, 1, 9); rect("#282c4c", 0, 51, W, 1);
}
function grandLibrary(rect: Rect) {
  rect("#4c3034", 0, 0, W, 56); const r = createRandom("books"), cs = ["#a8484c", "#4c7c9c", "#d8a858", "#5c8c64", "#8c5c94", "#d8c8a8"];
  for (const [x, w] of [[0, 20], [44, 20]] as const) { rect("#7c4c3c", x, 0, w, 46); for (let y = 2; y < 44; y += 9) { rect("#34202c", x + 1, y, w - 2, 8); for (let u = x + 1; u < x + w - 2; u += 2) { const h = 5 + r.int(3); rect(cs[r.int(6)]!, u, y + 8 - h, 2, h); rect("#f0d8a8", u, y + 9 - h + 1, 1, 1); } rect("#a86c4c", x, y + 8, w, 1); } }
  rect("#5c5c88", 21, 3, 22, 36); for (let j = 0; j < 9; j++) { const h = Math.floor(Math.sqrt(121 - (9 - j) ** 2)); rect("#4c3034", 21, 3 + j, 11 - h, 1); rect("#4c3034", 32 + h, 3 + j, 11 - h, 1); } sky((c, x, y, w, h) => rect(c, Math.max(23, x), y + 8, Math.min(18, w), h), ["#7c84b8", "#c89cb0", "#f4c89c"], 28); disc(rect, "#fff0c8", 32, 16, 4); for (const x of [31, 23, 40]) rect("#5c5c88", x, 6, 1, 33); for (const y of [16, 27]) rect("#5c5c88", 22, y, 20, 1);
  for (let y = 4; y < 46; y += 4) { rect("#d8a858", 15, y, 5, 1); } rect("#d8a858", 14, 3, 1, 43); rect("#d8a858", 20, 3, 1, 43); for (const x of [23, 40]) { rect("#d8a858", x, 30, 1, 14); disc(rect, "#ffe0a0", x + 1, 29, 2); }
  rect("#6c4038", 0, 45, W, 11); rect("#a86c4c", 0, 45, W, 1); for (let x = 5; x < W; x += 11) rect("#4c2c30", x, 46, 1, 10); rect("#a8484c", 12, 48, 40, 7); rect("#e8b868", 12, 48, 40, 1); rect("#e8b868", 12, 54, 40, 1);
  for (const [x, n] of [[4, 4], [54, 3]] as const) for (let i = 0; i < n; i++) { rect(cs[i]!, x + (i % 2), 44 - i * 2, 7, 2); rect("#f4e8cc", x + 6 + (i % 2), 44 - i * 2, 1, 1); }
}
function snowVillage(rect: Rect) {
  sky(rect, ["#283460", "#3c4c80", "#6070a4", "#94a0c8", "#d0c8dc"], 47); scatter(rect, "sv", 24, ["#fff8d8", "#a8b8e8"], 0, 20); disc(rect, "#fff4d4", 52, 9, 4);
  for (const [x, h] of [[8, 20], [30, 14], [52, 22]] as const) peak(rect, x, 42 - h, h, 1, "#7c8cbc", "#c0cce8");
  for (const [x, y, w] of [[3, 32, 14], [45, 30, 16], [24, 35, 10]] as const) { rect("#8c5848", x, y, w, 14); rect("#b87c5c", x, y, 2, 14); for (let j = 0; j < 7; j++) rect(j > 4 ? "#c8d8f0" : "#f8fcff", x - 2 + Math.max(0, 4 - j), y - 6 + j, w + 4 - Math.max(0, 4 - j) * 2, 1); for (let u = x + 3; u < x + w - 3; u += 5) { rect("#4c3440", u, y + 4, 4, 5); rect("#ffd880", u + 1, y + 5, 2, 3); } rect("#6c4850", x + w - 5, y - 9, 3, 5); rect("#f8fcff", x + w - 5, y - 10, 3, 1); for (let i = 0; i < 4; i++) rect("#e8ecf8", x + w - 4 + (i % 2) * 2, y - 13 - i * 3, 2, 2); }
  for (const [x, y, h] of [[20, 26, 20], [42, 27, 18], [62, 28, 18]] as const) { peak(rect, x, y, h, 0.32, "#3c6464", "#5c8c7c"); for (let j = 3; j < h; j += 4) rect("#f0f8ff", x - Math.round(j * 0.3), y + j, Math.round(j * 0.5), 1); }
  ground(rect, 45, "#e8f0fc", "#ffffff", ["#c0d0ec", "#ffffff"], "snow"); scatter(rect, "flake", 46, ["#ffffff"], 0, 46);
}
function fireworkRiver(rect: Rect) {
  sky(rect, ["#1c1c44", "#282858", "#3c3470", "#5c4480"], 34); scatter(rect, "fr", 26, ["#fff4d0", "#8c90d0"], 0, 28);
  for (const [cx, cy, r, c, l] of [[14, 11, 10, "#f07c6c", "#ffe0b0"], [49, 9, 9, "#70c8e8", "#e8ffff"], [31, 6, 6, "#f8cc60", "#fffbd8"], [59, 23, 5, "#c890f0", "#ffe8ff"], [4, 25, 4, "#90d890", "#f0ffe0"]] as const) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; for (let k = 2; k <= r; k++) if (k % 2 || k > r - 3) rect(k > r - 2 ? l : c, cx + Math.round(Math.cos(a) * k), cy + Math.round(Math.sin(a) * k), 1, 1); rect(l, cx, cy, 1, 1); }
  for (let x = 0; x < W; x += 6) { const h = 4 + ((x * 7) % 6); rect("#2c2850", x, 34 - h, 6, h); rect("#ffd080", x + 2, 36 - h, 1, 1); rect("#ffd080", x + 4, 37 - h, 1, 1); }
  rect("#342c60", 0, 34, W, 14); for (let y = 35; y < 48; y += 2) { rect("#e07c6c", 9 + ((y * 5) % 7), y, 9, 1); rect("#64a8d0", 45 + ((y * 3) % 6), y, 8, 1); rect("#d8ac58", 28 + (y % 5), y, 7, 1); }
  for (const [x, y] of [[3, 39], [54, 38], [18, 37], [41, 41]] as const) { rect("#f8a848", x, y, 4, 4); rect("#fff0b0", x + 1, y + 1, 2, 2); rect("#7c4438", x - 1, y + 4, 6, 1); }
  rect("#6c4048", 0, 47, W, 9); rect("#a86c60", 0, 47, W, 1); for (let x = 0; x < W; x += 7) { rect("#4c2c3c", x, 48, 1, 8); } for (const x of [0, 10, 52, 62]) { rect("#8c4444", x, 40, 2, 8); rect("#c86c58", x, 40, 1, 8); } rect("#c86c58", 0, 42, 12, 1); rect("#c86c58", 52, 42, 12, 1);
}
function bambooDawn(rect: Rect) {
  sky(rect, ["#7cb0a0", "#a8ccac", "#d8e4b8", "#fbeec8"], 48); disc(rect, "#fffbe4", 32, 20, 9);
  for (const [x, c, l, w] of [[2, "#8cb898", "#a4cca8", 2], [16, "#8cb898", "#a4cca8", 2], [45, "#8cb898", "#a4cca8", 2], [59, "#8cb898", "#a4cca8", 2], [8, "#4c8c5c", "#84bc70", 3], [20, "#4c8c5c", "#84bc70", 3], [42, "#4c8c5c", "#84bc70", 3], [52, "#38704c", "#6ca85c", 4], [-1, "#38704c", "#6ca85c", 4]] as const) { rect(c, x, 0, w, 48); rect(l, x, 0, 1, 48); for (let y = 5 + (x % 5); y < 48; y += 9) { rect("#d8e8a8", x, y, w, 1); rect("#2c5c40", x, y + 1, w, 1); } }
  const r = createRandom("leaf"); for (let i = 0; i < 54; i++) { const x = r.int(20) + (i % 2 ? 0 : 42), y = r.int(17), c = ["#38704c", "#5c9c58", "#90c470"][i % 3]!; rect(c, x, y, 3, 1); rect(c, x + 2, y + 1, 3, 1); }
  for (let y = 6; y < 44; y++) if (y % 2) rect("#fffbe4", 24 + Math.floor(y / 6), y, 3, 1);
  ground(rect, 46, "#6c9458", "#a8c878", ["#4c7848", "#8cb468"], "bam"); for (let y = 47; y < 56; y += 2) { const w = 10 + (y - 46) * 2; rect("#d8ccb0", 32 - w / 2, y, w, 1); rect("#b8a88c", 32 - w / 2, y + 1, w, 1); } for (const x of [12, 49]) { rect("#a8a49c", x, 38, 5, 9); rect("#d0ccc0", x, 38, 1, 9); rect("#8c8884", x - 1, 36, 7, 2); rect("#ffe090", x + 1, 40, 3, 3); }
}
function candyHills(rect: Rect) {
  sky(rect, ["#f8b8cc", "#fcccd4", "#fde0d4", "#fff4dc"], 40); for (const [x, y] of [[4, 8], [40, 5], [22, 15]] as const) { disc(rect, "#ffffff", x + 4, y, 3); disc(rect, "#ffffff", x + 9, y - 1, 4); disc(rect, "#ffe8f0", x + 14, y + 1, 3); }
  for (const [x, y, r, c, l] of [[10, 48, 20, "#f0a0b8", "#ffc8d4"], [54, 50, 22, "#a8d8c8", "#d0f0e0"], [32, 52, 16, "#f8d890", "#fff0c0"]] as const) { disc(rect, c, x, y, r); for (let i = 0; i < 12; i++) rect(l, x - r + 5 + ((i * 7) % (r * 2 - 10)), y - r + 5 + ((i * 5) % 12), 3, 1); }
  for (const [x, y, r, c] of [[8, 20, 6, "#e8607c"], [56, 17, 7, "#6cb4d8"], [48, 32, 4, "#f0a048"]] as const) { rect("#fff8f0", x - 1, y + r, 2, 46 - y - r); disc(rect, c, x, y, r); for (let i = 0; i < 26; i++) { const a = i * 0.5, k = i * r / 28; rect("#fff4f4", Math.round(x + Math.cos(a) * k), Math.round(y + Math.sin(a) * k), 1, 1); } }
  for (const x of [18, 60, 1]) { rect("#a8684c", x, 34, 5, 13); rect("#d09870", x, 34, 1, 13); rect("#fff4ec", x - 1, 32, 7, 4); rect("#e84c64", x + 1, 29, 3, 3); }
  ground(rect, 46, "#fbe4c4", "#fff8e8", ["#f0a0b8", "#a8d8c8", "#f8d070"], "candy");
}
function hauntedManor(rect: Rect) {
  sky(rect, ["#241c3c", "#382c58", "#58407c", "#88588c", "#c8808c"], 47); disc(rect, "#8c6494", 46, 14, 11); disc(rect, "#fbe8c0", 46, 14, 9); for (const [x, y] of [[42, 11], [48, 17], [49, 9]] as const) rect("#e4c8a0", x, y, 3, 2);
  const wall = "#342848", light = "#4c3c64"; for (const [x, y, w] of [[8, 20, 10], [20, 28, 26], [46, 24, 9]] as const) { rect(wall, x, y, w, 46 - y); rect(light, x, y, 1, 46 - y); } peak(rect, 13, 7, 13, 0.55, "#241c34", "#4c3c64"); peak(rect, 50, 13, 11, 0.5, "#241c34", "#4c3c64"); for (let j = 0; j < 7; j++) rect("#241c34", 19 - j * 0 + (6 - j), 22 + j, 28 - (6 - j) * 2, 1);
  for (const [x, y] of [[11, 24], [11, 33], [23, 32], [40, 32], [49, 29], [49, 37]] as const) { rect("#f0a840", x, y, 3, 5); rect("#ffe890", x + 1, y + 1, 1, 3); rect(wall, x, y + 2, 3, 1); }
  for (const [x, k] of [[1, 1], [62, -1]] as const) { rect("#1c1428", x, 22, 2, 26); for (let i = 0; i < 6; i++) { rect("#1c1428", k > 0 ? x + 2 + i : x - 1 - i, 28 - i, 1, 2); rect("#1c1428", k > 0 ? x + 1 + i : x - i, 36 - Math.floor(i / 2), 1, 1); } }
  for (const [x, y] of [[26, 9], [33, 15], [22, 16], [58, 6]] as const) { rect("#140e20", x, y, 2, 1); rect("#140e20", x - 2, y - 1, 2, 1); rect("#140e20", x + 2, y - 1, 2, 1); }
  ground(rect, 46, "#3c3450", "#6c5880", ["#2c243c", "#584870"], "grave"); for (const x of [5, 53]) { rect("#8c88a0", x, 41, 6, 7); rect("#b4b0c4", x, 41, 1, 7); rect("#8c88a0", x + 1, 40, 4, 1); rect("#5c5874", x + 2, 43, 2, 1); } for (const x of [16, 46]) { rect("#e8843c", x, 45, 5, 4); rect("#f8b860", x + 1, 45, 1, 4); rect("#ffe890", x + 1, 46, 1, 1); rect("#ffe890", x + 3, 46, 1, 1); rect("#6c8c48", x + 2, 44, 1, 1); }
}
function rooftop(rect: Rect) {
  sky(rect, ["#5c70b0", "#947cb4", "#d08ca4", "#f4ac84", "#fcd894"], 47); disc(rect, "#fff4c8", 32, 32, 8);
  for (const [x, y, w] of [[2, 10, 20], [38, 6, 22], [24, 17, 14]] as const) { rect("#f8c8b8", x, y, w, 2); rect("#fce0cc", x + 3, y - 1, w - 8, 1); }
  const r = createRandom("roof"); for (let x = 0; x < W; x += 7) { const h = 8 + r.int(14), c = x % 2 ? "#7c5c84" : "#94688c"; rect(c, x, 44 - h, 7, h); rect("#c08ca0", x, 44 - h, 1, h); for (let y = 46 - h; y < 43; y += 3) if (r.int(3)) rect("#ffd890", x + 3, y, 2, 1); }
  for (const x of [0, 63]) rect("#5c4c6c", x, 32, 1, 15); for (let x = 0; x < W; x += 4) rect("#6c5c7c", x, 36, 1, 10); rect("#8c7894", 0, 35, W, 1); rect("#8c7894", 0, 41, W, 1);
  rect("#a88c94", 0, 46, W, 10); rect("#d8b8ac", 0, 46, W, 1); for (let x = 6; x < W; x += 12) rect("#8c707c", x, 47, 1, 9); rect("#8c707c", 0, 51, W, 1);
  rect("#74808c", 3, 26, 11, 16); rect("#a8b4b8", 3, 26, 2, 16); rect("#5c6474", 2, 25, 13, 2); for (const x of [4, 12]) rect("#5c4c6c", x, 42, 1, 6); rect("#8c5844", 49, 44, 12, 2); rect("#c08860", 49, 44, 12, 1); for (const x of [50, 59]) rect("#5c4048", x, 46, 1, 5); for (let i = 0; i < 12; i++) rect("#4c4060", i * 3 + 20, 5 + Math.round(((i - 6) ** 2) / -9) + 6, 3, 1); for (const [i, c] of ["#f07c6c", "#f8e0a0", "#78b8a8", "#f8e0a0", "#f07c6c"].entries()) { rect(c, 23 + i * 6, 11 - Math.abs(i - 2), 3, 3); }
}
function cozyRoom(rect: Rect) {
  rect("#d8b490", 0, 0, W, 46); for (let x = 0; x < W; x += 6) rect("#e4c4a0", x, 0, 3, 46); rect("#a8785c", 0, 40, W, 6); rect("#c89470", 0, 40, W, 1);
  rect("#8c5c48", 22, 5, 20, 20); sky((c, x, y, w, h) => rect(c, Math.max(24, x), y + 7, Math.min(16, w), h), ["#34406c", "#586498", "#8c84b0"], 16); disc(rect, "#fff0c0", 36, 11, 2); for (const [x, y] of [[26, 9], [29, 14], [38, 18]] as const) rect("#fff8e0", x, y, 1, 1); rect("#8c5c48", 31, 5, 2, 20); rect("#8c5c48", 22, 14, 20, 1); for (const x of [18, 42]) { rect("#c8606c", x, 3, 5, 25); rect("#e88c8c", x, 3, 1, 25); rect("#e88c8c", x + 3, 3, 1, 25); } rect("#8c5c48", 16, 2, 33, 2);
  rect("#8c4c40", 0, 26, 15, 20); rect("#b8705c", 0, 26, 15, 2); rect("#2c1c24", 3, 31, 9, 13); for (const [x, y, w, c] of [[4, 40, 7, "#e8602c"], [5, 36, 5, "#f8a040"], [6, 38, 3, "#fff0a0"], [7, 33, 2, "#f8a040"]] as const) rect(c, x, y, w, 44 - y); rect("#5c3c34", 3, 43, 9, 2);
  for (const [x, c] of [[3, "#6cac7c"], [10, "#f0d890"]] as const) { rect(c, x, 21, 3, 5); } rect("#7c5040", 50, 14, 14, 32); for (let y = 16; y < 44; y += 8) { rect("#4c3034", 51, y, 13, 7); ["#c8606c", "#5c94b0", "#e0b060", "#6cac7c"].forEach((c, i) => rect(c, 52 + i * 3, y + 1 + (i % 2), 2, 6 - (i % 2))); }
  rect("#a06c50", 0, 46, W, 10); rect("#c89470", 0, 46, W, 1); for (let y = 49; y < 56; y += 3) rect("#8c5844", 0, y, W, 1); for (let j = 0; j < 7; j++) { const w = 22 + Math.round(7 * Math.sin(((j + 0.5) / 7) * Math.PI)); rect(j % 2 ? "#f0dcc0" : "#c8606c", 32 - w, 48 + j, w * 2, 1); }
}
function mistFalls(rect: Rect) {
  sky(rect, ["#84b8d8", "#acd0e0", "#d8e8e0"], 30); for (const [x, y, h, s] of [[4, 6, 40, 0.5], [60, 4, 42, 0.5]] as const) peak(rect, x, y, h, s, "#5c7c80", "#84a49c");
  for (const [x, w, y] of [[0, 20, 14], [44, 20, 12], [20, 24, 18]] as const) { rect("#547068", x, y, w, 34); rect("#7c9c80", x, y, w, 2); scatter((c, u, v, a, b) => rect(c, x + (u % (w - 3)), v, a, b), "rock" + x, 22, ["#3c5854", "#74948c"], y + 3, 28, 3); }
  for (const [x, w, y] of [[25, 14, 19], [10, 5, 16], [50, 4, 14]] as const) { rect("#c8e8f8", x, y, w, 30); for (let i = 0; i < w * 3; i++) rect(i % 3 ? "#ffffff" : "#90c4e4", x + (i % w), y + ((i * 11) % 24), 1, 5); }
  for (const [x, y] of [[3, 12], [16, 13], [46, 10], [59, 11], [21, 17], [42, 17]] as const) { disc(rect, "#3c7850", x, y, 3); disc(rect, "#74b068", x - 1, y - 1, 2); }
  rect("#58a4c0", 0, 44, W, 12); scatter(rect, "pool", 26, ["#a8dcec", "#4484a8"], 45, 10, 5); for (const [x, y, r] of [[26, 44, 4], [34, 45, 5], [12, 44, 3], [52, 43, 3], [41, 44, 3], [21, 45, 3]] as const) disc(rect, "#f4fcff", x, y, r); for (let i = 0; i < 5; i++) for (let x = 0; x < 34; x++) { const y = 34 - Math.round(Math.sqrt(Math.max(0, 300 - (x - 17) ** 2))) + i; if (x % 2 === i % 2) rect(["#f09090", "#f8d088", "#a8e0a0", "#90c0f0", "#c0a0e8"][i]!, 15 + x, y + 8, 1, 1); }
  rect("#7c8c84", 18, 49, 28, 7); rect("#b0bcac", 18, 49, 28, 1); rect("#5c6c68", 18, 55, 28, 1);
}
function autumnGate(rect: Rect) {
  sky(rect, ["#e89c70", "#f0b880", "#f8d49c", "#fcecc4"], 47); for (const [x, h] of [[12, 16], [46, 20], [30, 11]] as const) peak(rect, x, 47 - h, h, 1.3, "#c8886c", "#dca484");
  for (const [x, y, r] of [[3, 16, 9], [13, 24, 6], [60, 14, 10], [51, 25, 6]] as const) { rect("#6c4038", x - 1, y, 2, 44 - y); disc(rect, "#b83c34", x, y, r); disc(rect, "#e06c3c", x - 1, y - 2, Math.max(2, r - 3)); scatter((c, u, v, a, b) => { const px = x - r + 2 + (u % (r * 2 - 3)); rect(c, px, v, a, b); }, "au" + x, 12, ["#f8b04c", "#8c2c30"], y - r + 3, r + 2, 2); }
  for (const x of [17, 43]) { rect("#c84038", x, 3, 4, 44); rect("#e87058", x, 3, 1, 44); rect("#8c2c30", x + 3, 3, 1, 44); rect("#e8c068", x, 2, 4, 1); rect("#a8a098", x - 1, 45, 6, 3); }
  for (const y of [11, 17]) { rect("#c84038", 13, y, 38, 2); rect("#e87058", 13, y, 38, 1); } for (let x = 21; x < 43; x += 2) { rect("#c84038", x, 5, 1, 13); rect("#e8c068", x, 4, 1, 2); } disc(rect, "#e8c068", 32, 14, 4); disc(rect, "#c84038", 32, 13, 3); rect("#4c6cac", 29, 14, 6, 3); rect("#e8c068", 31, 12, 2, 4);
  ground(rect, 46, "#b88858", "#e0b478", ["#c84c38", "#e8983c", "#94684c"], "aut"); for (let j = 0; j < 4; j++) { rect("#d8c8b0", 20 - j * 2, 47 + j * 2, 24 + j * 4, 1); rect("#a8947c", 20 - j * 2, 48 + j * 2, 24 + j * 4, 1); } scatter(rect, "fall", 16, ["#e06c3c", "#f8b04c", "#b83c34"], 6, 40, 2);
}

export const VISTAS = {
  "background.sea-palace": seaPalace, "background.star-deck": starDeck, "background.firework-river": fireworkRiver, "background.grand-library": grandLibrary, "background.haunted-manor": hauntedManor, "background.mist-falls": mistFalls,
  "background.snow-village": snowVillage, "background.candy-hills": candyHills, "background.bamboo-dawn": bambooDawn, "background.sunset-rooftop": rooftop, "background.cozy-room": cozyRoom, "background.autumn-gate": autumnGate,
} as const;
