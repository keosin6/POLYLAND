import { brimmed, hat, shoes, wreath } from "./gear";
import { face, LEGS, legTube, lid } from "./body";
import { ellipse, mirror, type Point } from "./shading";
import { Z, type Brush, type DrawnPart } from "./sprite";

const GOLD = "#e9b659", PALE = "#fff0b8";
/** 앞뒤 모습에는 양쪽에, 옆모습에는 한쪽에 그린다. 왼쪽 것만 그리면 된다. */
const pair = (b: Brush, color: string | Brush["colors"]["hair"], points: readonly Point[], paint?: Parameters<Brush["shape"]>[3]) => {
  if (b.facing === "side") { b.shape("head", color, points.map(([x, y]) => [x + 3.4, y] as const), paint); return; }
  b.shape("head", color, points, paint);
  b.shape("head", color, mirror(points), { ...paint, lift: (paint?.lift ?? 0) - 0.1 });
};

// ---- 모자와 머리 장식 ----
export const royalCrown = hat("hat.royal-crown", (b) => {
  b.shape("head", "#9c2f42", [[16, 9], [18, 3.4], [24, 1.6], [30, 3.4], [32, 9]], { soft: true });
  b.shape("head", GOLD, [[14.4, 12.4], [12.6, 2.6], [17.6, 6.6], [20.4, 0.6], [24, 5.6], [27.6, 0.6], [30.4, 6.6], [35.4, 2.6], [33.6, 12.4]], { lift: 0.08 });
  b.shape("head", "#d39a3c", [[14.4, 10], [33.6, 10], [33.4, 13], [14.6, 13]]);
  const gems = b.facing === "back" ? [] : ([[12, "#5f9fd0"], [15, "#c8434c"], [18, "#5fae82"]] as const);
  for (const [x, c] of gems) { b.dot("head", c, x, 7, 2, 1); b.dot("head", "#fff6e0", x, 7); }
  b.spark("head", "#fffbe0", 13, 1, 0); b.spark("head", "#fffbe0", 22, 3, 1);
}, true);
export const crystalTiara = hat("hat.crystal-tiara", (b) => {
  const side = b.facing === "side";
  if (b.facing === "back") { b.shape("head", "#c9d3e6", [[15, 11], [33, 11], [33, 12.6], [15, 12.6]]); return; }
  b.shape("head", "#d6deee", side ? [[17, 12], [21, 9.6], [25, 9.4], [28, 3.6], [31, 9], [33, 13], [30, 13.4]] : [[14.6, 14], [15.6, 9], [18.4, 10], [20, 5.6], [22, 8], [24, 1.6], [26, 8], [28, 5.6], [29.6, 10], [32.4, 9], [33.4, 14], [24, 12]], { lift: 0.12 });
  const x = side ? 18 : 15; b.dot("head", "#5f9fd8", x, 5, 2, 2); b.dot("head", "#d8f0ff", x, 5);
  b.spark("head", "#ffffff", x + 1, 2, 0); if (!side) { b.spark("head", "#e6f6ff", 11, 6, 1); b.spark("head", "#e6f6ff", 20, 6, 1); }
}, true);
export const halo = hat("hat.halo", (b) => {
  const cx = b.facing === "side" ? 22 : 24;
  b.shape("float", "#f7d676", ellipse(cx, 2.4, 9.4, 2.9), { lift: 0.25, z: Z.hat });
  const inner = ellipse(cx, 2.3, 6.2, 1.1); b.shape("float", b.colors.hair, inner, { lift: -0.5, cast: false, z: Z.hat });
  b.spark("float", "#fffbe0", 11, 0, 0); b.spark("float", "#fffbe0", 20, 2, 1);
}, true);
export const demonHorns = hat("hat.demon-horns", (b) => {
  pair(b, "#8f3646", [[15.6, 13.4], [12, 10.4], [9.6, 5.6], [11.4, 0.6], [13.4, 4.4], [16.4, 7.4], [20.6, 10]], { fade: { to: "#4a2338", from: 3, until: 13 }, lift: 0.1 });
  pair(b, "#e08a72", [[11, 4], [11.4, 0.6], [12.8, 3.6]], { cast: false });
}, true);
const ears = (b: Brush, outer: Point[], inner: Point[], innerColor: string, tip?: string) => {
  pair(b, b.colors.hair, outer, { grain: "hair", lift: 0.08 });
  if (tip) pair(b, tip, [outer[1]!, outer[2]!, outer[3]!], { cast: false });
  if (b.facing !== "back") pair(b, innerColor, inner, { cast: false });
};
export const catEars = hat("hat.cat-ears", (b) => {
  ears(b, [[13.4, 14], [12.6, 5], [13, 2], [16, 4], [21.4, 9.6]], [[15, 11], [14.2, 5.4], [18.6, 9.4]], "#e8a0a4");
  if (b.facing !== "back") { const x = b.facing === "side" ? 12 : 9; b.dot("head", "#c8434c", x, 8, 2, 1); b.dot("head", "#f2c868", x + 1, 9, 1, 2); }
}, true);
export const foxEars = hat("hat.fox-ears", (b) => {
  ears(b, [[13, 14.6], [10, 5], [10.4, 0.6], [15, 3.4], [21.4, 9]], [[14.4, 11.4], [12.4, 4.4], [18.4, 8.6]], "#fff2dc", "#3a2a34");
  if (b.facing !== "back") { const x = b.facing === "side" ? 24 : 31; b.shape("head", "#e88fa0", ellipse(x, 13.4, 2.6, 2.4)); b.shape("head", "#fff0e0", ellipse(x, 13.2, 1, 1), { cast: false }); b.dot("head", "#d9705a", Math.round(x / 1.5) + 1, 10, 1, 4); }
}, true);
export const bunnyEars = hat("hat.bunny-ears", (b) => {
  pair(b, "#f6efe9", [[16, 12], [13.4, 5], [13.6, -1.4], [17, -2.4], [19.4, 3], [20.4, 10.6]], { soft: true });
  if (b.facing !== "back") pair(b, "#eaa4b0", [[16.8, 9.6], [15.2, 4], [16, 0.4], [18, 4], [18.6, 9.4]], { cast: false });
  b.shape("head", "#3a3a5c", [[14.4, 11], [24, 9], [33.6, 11], [33.6, 13], [24, 11.2], [14.4, 13]]);
}, true);
export const witchHat = hat("hat.witch", (b) => {
  const k = b.facing === "back" ? -1 : 1, at = (p: Point[]): Point[] => { const q = p.map(([x, y]) => [24 + (x - 24) * k, y] as const); return k < 0 ? q.reverse() : q; };
  b.shape("head", "#4a3a6e", at([[14.6, 14], [18, 6], [22, 0.6], [30, -2.4], [37, 0.6], [38.4, 4], [33, 2.8], [31.6, 6], [33.6, 14]]), { grain: "cloth" });
  b.shape("head", "#c98a3e", [[14.8, 10.4], [33.2, 10.4], [34, 13.8], [14, 13.8]], { grain: "cloth" });
  b.shape("head", "#4a3a6e", ellipse(24, 15, 15.4, 3), { grain: "cloth", lift: 0.05 });
  if (b.facing !== "back") { const x = b.facing === "side" ? 17 : 15; b.dot("head", PALE, x, 7, 2, 2); b.dot("head", "#a8702f", x, 8); }
  b.spark("head", "#f7d880", k > 0 ? 25 : 6, 2, 0); for (const [x, y] of [[13, 5], [19, 3]] as const) b.dot("head", "#e9c676", k > 0 ? x : 31 - x, y);
});
/** 갓. 넓은 양태 아래로 구슬 갓끈을 늘어뜨린다. */
export const gat = hat("hat.gat", (b) => {
  b.shape("head", "#2b2734", [[17.4, 13], [18.4, 2], [21, 0.6], [27, 0.6], [29.6, 2], [30.6, 13]], { grain: "cloth" });
  b.shape("head", "#6a4a5c", [[17.4, 10.4], [30.6, 10.4], [30.8, 12.6], [17.2, 12.6]], { cast: false });
  b.shape("head", "#2b2734", ellipse(24, 14, 17.4, 2.8), { grain: "cloth", lift: 0.04 });
  if (b.facing === "back") return;
  const beads: readonly (readonly [number, number])[] = b.facing === "side" ? [[17, 12], [17, 14], [17, 16], [17, 18], [17, 20], [17, 22]] : [[9, 12], [9, 14], [9, 16], [10, 18], [12, 19], [14, 20], [22, 12], [22, 14], [22, 16], [21, 18], [19, 19], [17, 20]];
  beads.forEach(([x, y], i) => b.dot("head", i % 3 === 2 ? "#c8434c" : "#e6b85c", x, y, 1, 1, Z.hat));
});
export const jokduri = hat("hat.jokduri", (b) => {
  b.shape("head", "#2f2a3e", [[17.4, 11], [18.4, 4], [24, 2], [29.6, 4], [30.6, 11], [24, 12]], { grain: "cloth" });
  b.shape("head", "#b8384a", [[18.6, 5], [24, 1.6], [29.4, 5], [24, 7.4]], { cast: false });
  for (const [x, c] of [[13, "#5fa8c0"], [15, "#f2c868"], [18, "#e07a8a"]] as const) b.dot("head", c, x, 6, 1, 1);
  b.shape("head", "#f2c868", ellipse(24, 1, 2, 2)); b.dot("head", "#e07a8a", 16, 0);
  if (b.facing !== "back") for (const x of b.facing === "side" ? [20] : [11, 20]) { b.dot("head", "#f2c868", x, 8, 1, 2); b.dot("head", "#b8384a", x, 10, 1, 2); }
}, true);
export const plumeHelm = hat("hat.plume-helm", (b) => {
  const side = b.facing === "side";
  b.shape("head", "#b8343e", side ? [[28, 4], [22, -1.6], [13, 0], [7.6, 7], [6, 16], [10, 21], [13, 12], [19, 6]] : [[20.6, 6], [21, -1.6], [24, -2.6], [27, -1.6], [27.4, 6]], { grain: "hair", soft: true });
  b.shape("head", "#aeb4c4", [[13.4, 17], [13.6, 9], [18, 4.4], [24, 3], [30, 4.4], [34.4, 9], [34.6, 17]], { soft: true, lift: 0.08 });
  b.shape("head", GOLD, [[13.4, 12.6], [34.6, 12.6], [34.6, 15.4], [13.4, 15.4]]);
  if (b.facing === "back") return;
  pair(b, "#8d94a8", [[13, 15], [16.4, 15], [16.8, 23], [14, 21.6]]);
  b.shape("head", "#d9a441", side ? [[29, 6], [32, 6], [33, 14], [30, 14]] : [[22.6, 5], [25.4, 5], [25, 16], [23, 16]]);
});
export const roseBand = hat("hat.rose-band", (b) => {
  b.shape("head", "#2f2636", [[14, 14], [17, 9.4], [24, 7.4], [31, 9.4], [34, 14], [31.6, 13.6], [24, 10], [16.4, 13.6]], { grain: "cloth" });
  const flip = b.facing === "back", at = (x: number) => (flip ? 48 - x : x), roses: readonly (readonly [number, number, number, string])[] = b.facing === "side" ? [[21, 9.6, 3.6, "#b8344a"], [26, 11.4, 2.4, "#e58a98"]] : [[31, 9.4, 3.9, "#b8344a"], [26.4, 8.2, 2.5, "#e58a98"], [34.6, 13.4, 2.3, "#f3d5d0"]];
  for (const [x, y] of [[36, 9.4], [28.6, 5.4]] as const) if (b.facing !== "side") b.shape("head", "#5f8a55", ellipse(at(x), y, 2.2, 1.6));
  for (const [x, y, r, c] of roses) { b.shape("head", c, ellipse(at(x), y, r, r * 0.92)); if (r > 3) { b.dot("head", "#7a1f38", Math.floor(at(x) / 1.5), Math.floor(y / 1.5), 2, 1); b.dot("head", "#e8788a", Math.floor(at(x) / 1.5), Math.floor(y / 1.5) - 1); } }
}, true);
export const moonPins = hat("hat.moon-pins", (b) => {
  const k = b.facing === "back" ? -1 : 1, x0 = b.facing === "side" ? 21 : 31, at = (x: number, y: number): Point => [24 + (x0 + x - 24) * k, 11 + y];
  const p = (pts: Point[]): Point[] => { const q = pts.map(([x, y]) => at(x, y)); return k < 0 ? q.reverse() : q; };
  b.shape("head", "#f3d27a", p([[1, -6], [-3.4, -4], [-4.6, 0], [-2.4, 3.8], [1.8, 4.6], [-0.6, 1.4], [-1, -2.4]]), { lift: 0.15 });
  const [sx, sy] = at(3, 0); b.shape("head", "#a9c4f0", ellipse(sx, sy, 1.7, 1.7));
  const X = Math.round(sx / 1.5) - (k < 0 ? 1 : 0); for (const [i, c] of ["#f3d27a", "#a9c4f0", "#f3d27a", "#e3b0d0"].entries()) b.dot("head", c, X, 10 + i, 1, 1, Z.hat);
  b.spark("head", "#fffbe0", X + 2 * k, 4, 0); b.spark("head", "#e0ecff", X - 5 * k, 5, 1);
}, true);
export const orchidCrown = hat("hat.wisteria", (b) => {
  wreath(b, (x, y, i) => { b.shape("head", i % 2 ? "#8f78c4" : "#b79ce0", ellipse(x, y, 2.4, 2.2)); b.shape("head", "#7fa86a", ellipse(x + 1.8, y - 2, 1.4, 1), { cast: false }); });
  for (const x of b.facing === "side" ? [10] : [8, 22]) for (let i = 0; i < 7; i++) b.dot("head", ["#c9b0ee", "#9a82d0", "#b79ce0", "#7c66b4"][i % 4]!, x + (i % 2), 11 + i, i < 5 ? 2 : 1, 1, Z.hat);
}, true);
export const captainHat = hat("hat.captain", (b) => {
  const side = b.facing === "side";
  brimmed(b, "#3a2a3e", "#8c2f3e", 9, 5);
  b.shape("head", "#3a2a3e", side ? [[8, 15], [12, 7], [20, 4.4], [32, 6.4], [39, 13], [32, 13.4], [22, 15.6]] : [[7, 14], [10.4, 7.6], [17, 5], [24, 2.6], [31, 5], [37.6, 7.6], [41, 14], [33, 13.4], [24, 16], [15, 13.4]], { grain: "cloth" });
  for (const [x, y] of side ? [[6, 9], [8, 7], [11, 5], [15, 4], [19, 5], [23, 7]] : [[5, 8], [7, 5], [10, 4], [13, 3], [18, 3], [21, 4], [24, 5], [26, 8]]) b.dot("head", GOLD, x!, y!, 1, 1);
  if (b.facing !== "back") { const x = side ? 18 : 15; b.dot("head", PALE, x, 6, 2, 2); b.dot("head", GOLD, x - 1, 8, 4, 1); }
  b.shape("head", "#f3ead8", b.facing === "back" ? [[16, 7], [10, 1], [5, 1.6], [7, 6], [13, 9]] : side ? [[16, 7], [10, 0.6], [4, 2], [6, 6.4], [13, 9]] : [[32, 7], [37, 0.6], [43, 1.6], [41, 6], [35, 9]], { soft: true });
});

// ---- 안경과 가면 ----
const mask = (id: string, draw: DrawnPart["draw"]): DrawnPart => ({ id, slot: "glasses", draw: (b) => { if (b.facing !== "back") draw(b); } });
export const masquerade = mask("glasses.masquerade", (b) => {
  const c = "#6a3f7c", side = b.facing === "side";
  for (const [x, w] of side ? [[16, 5]] : [[11, 5], [16, 5]]) { b.dot("head", c, x!, 13, w); b.dot("head", c, x!, 14, 1, 2); b.dot("head", c, x! + w! - 1, 14, 1, 2); b.dot("head", c, x!, 16, w); }
  for (const x of side ? [16, 20] : [11, 20]) b.dot("head", GOLD, x, 12); b.dot("head", GOLD, side ? 18 : 15, 13, side ? 1 : 2);
  b.shape("head", "#c8a0d8", side ? [[24, 18], [20, 12], [17, 12.6], [20, 18]] : [[31, 18], [36, 11], [39, 12.4], [35, 19]]);
});
export const foxMask = mask("glasses.fox-mask", (b) => {
  const side = b.facing === "side", x = side ? 11 : 20, y = 6;
  ["w   w ", "ww ww ", "wwwwwr", "wkwkw ", "rwwwr ", " www  ", "  k   "].forEach((row, dy) => [...row].forEach((k, dx) => { if (k !== " ") b.dot("head", { w: "#fbf4ea", r: "#c8434c", k: "#2a1c28" }[k]!, x + dx, y + dy, 1, 1, Z.hat + 5); }));
  b.dot("head", "#c8434c", x + 1, y + 7, 1, 3, Z.hat + 5);
});
export const eyePatch = mask("glasses.eye-patch", (b) => {
  const side = b.facing === "side", x = side ? 17 : 17;
  b.dot("head", "#241c2a", x, 13, 3, 3); b.dot("head", "#241c2a", x + (side ? 0 : 0), 16, 2, 1); b.dot("head", "#4a3f56", x, 13);
  for (const [dx, dy] of side ? [[16, 12], [15, 11], [14, 11]] : [[16, 12], [15, 12], [14, 11], [13, 11], [12, 10], [20, 13]]) b.dot("head", "#33283c", dx!, dy!);
  b.dot("head", GOLD, x + 1, 14);
});
export const starShades = mask("glasses.star-shades", (b) => {
  for (const x of b.facing === "side" ? [17] : [11, 17]) {
    b.dot("head", "#e9a83e", x + 1, 12, 2); b.dot("head", "#e9a83e", x, 13, 4); b.dot("head", "#e9a83e", x, 14, 4, 2); b.dot("head", "#e9a83e", x, 16); b.dot("head", "#e9a83e", x + 3, 16);
    b.dot("head", "#8a3f6c", x + 1, 14, 2, 1); b.dot("head", "#c8688c", x + 1, 13, 1, 1);
  }
  if (b.facing === "front") b.dot("head", "#e9a83e", 15, 14, 2);
});
export const chainGlasses = mask("glasses.gold-chain", (b) => {
  for (const x of b.facing === "side" ? [17] : [12, 17]) { b.dot("head", "#c99a3c", x, 16, 3); b.dot("head", "#c99a3c", b.facing === "side" || x > 12 ? x + 2 : x, 14, 1, 2); b.dot("head", "#e6f2f6", x + 1, 15); }
  if (b.facing === "front") b.dot("head", "#c99a3c", 15, 15, 2);
  for (const [x, y] of b.facing === "side" ? [[15, 16], [14, 18], [14, 20]] : [[10, 16], [10, 18], [11, 20], [21, 16], [21, 18], [20, 20]]) b.dot("head", "#f0cf78", x!, y!);
});

// ---- 얼굴 ----
/** 눈동자 색을 정해 둔 눈 */
const gem = (bright: string, mid: string, deep: string) => (b: Brush, out: number, iris: number, glint = true) => {
  const edge = out + Math.sign(out - iris);
  lid(b, out, iris, 13); if (b.facing === "front") b.dot("head", "#1d141c", edge, 14);
  b.dot("head", "#f8f3de", out, 14, 1, 3); b.dot("head", deep, iris, 14); b.dot("head", mid, iris, 15); b.dot("head", bright, iris, 16);
  if (glint) b.dot("head", "#ffffff", iris, 14);
};
const ruby = gem("#f07a6a", "#c0303c", "#6e1428"), sapphire = gem("#8fd0f0", "#3f78c8", "#22386e"), amber = gem("#ffe08a", "#e0a030", "#8a4f1c"), amethyst = gem("#e0a8f0", "#9a58c8", "#4a2478");
const smirk = (color: string) => (b: Brush, x: number) => b.dot("head", color, x, 17, b.facing === "front" ? 2 : 1);
const blush = (b: Brush) => { for (const x of b.facing === "front" ? [12, 13, 18, 19] : [18]) b.dot("head", "#e88f80", x, 17); };
export const oddEyes = face("face.odd-eyes", (b, o, i, right) => (right ? amber : sapphire)(b, o, i), smirk("#a4473f"));
export const rubyEyes = face("face.ruby-eyes", (b, o, i) => { ruby(b, o, i, false); b.dot("head", "#1d141c", o, 14); }, (b, x) => { b.dot("head", "#7f2c38", x, 17, b.facing === "front" ? 2 : 1); b.dot("head", "#fffaf0", b.facing === "front" ? x + 1 : x, 18); });
export const starryEyes = face("face.starry-eyes", (b, o, i) => { amethyst(b, o, i); b.dot("head", "#fff0a8", i, 16); }, (b, x) => { blush(b); smirk("#c0665a")(b, x); });
export const shyFace = face("face.shy", (b, o, i) => { sapphire(b, o, i); }, (b, x) => { blush(b); b.dot("head", "#a4473f", x, 17); });
export const catGrin = face("face.cat-grin", (b, o, i) => amber(b, o, i, false), (b, x) => { b.dot("head", "#5c2a30", x - 1, 17); b.dot("head", "#5c2a30", x, 18, 2); if (b.facing === "front") b.dot("head", "#5c2a30", x + 2, 17); });

// ---- 신발 ----
const dressed = (base: DrawnPart, extra: (b: Brush) => void): DrawnPart => ({ ...base, draw(b) { base.draw(b); extra(b); } });
const shins = (b: Brush, color: string, from: number, to: number, w: number, z: number, paint = {}) => { for (const leg of LEGS) b.shape(leg, color, legTube(leg, b.facing === "side", from, to, w, w), { z: b.facing === "side" && leg === "legR" ? Z.legs - 3 : z, ...paint }); };
export const goldGreaves = dressed(shoes("shoes.gold-greaves", "#c9963e", "#5f3d2b", 46.6, "#f3d684"), (b) => shins(b, "#e9c05e", 47.6, 51, 1.1, Z.shoes + 1, { lift: 0.2 }));
export const glassHeels = dressed(shoes("shoes.glass-heels", "#a9cfe6", "#6f94bc", 54, "#eef8ff"), (b) => { b.spark("legL", "#ffffff", b.facing === "side" ? 17 : 12, 36, 0); if (b.facing !== "side") b.spark("legR", "#ffffff", 20, 36, 1); });
export const flowerShoes = dressed(shoes("shoes.kkotsin", "#c8485a", "#f6ead6", 55), (b) => { for (const [leg, x] of b.facing === "side" ? ([["legL", 17]] as const) : ([["legL", 12], ["legR", 19]] as const)) b.dot(leg, "#f2c868", x, 35, 1, 1, Z.shoes + 1); });
export const wingedBoots = dressed(shoes("shoes.winged-boots", "#8a5a3c", "#33242b", 49, "#e9b659"), (b) => {
  for (const [leg, flip] of b.facing === "side" ? ([["legL", false]] as const) : ([["legL", false], ["legR", true]] as const)) {
    const x = b.facing === "side" ? 20 : 17, w: Point[] = [[x, 54], [x - 6, 45.6], [x - 5, 50], [x - 6.4, 51.4], [x - 1.6, 56]];
    b.shape(leg, "#f8f1e2", flip ? mirror(w) : w, { z: Z.shoes + 1, lift: 0.1 });
  }
});
export const laceBoots = dressed(shoes("shoes.lace-boots", "#352c42", "#171320", 43.6, "#8a4a5c"), (b) => { if (b.facing !== "back") for (const y of [47, 50, 53]) shins(b, "#c9b0c4", y, y + 1, 1, Z.shoes + 1, { cast: false }); });
