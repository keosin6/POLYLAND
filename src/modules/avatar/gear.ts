import { LEGS, legTube, legX } from "./body";
import { ellipse, mirror, type Point } from "./shading";
import { Z, type Brush, type DrawnPart, type SheetPart } from "./sprite";

// ---- 신발 ----
export const shoes = (id: string, color: string, sole: string, top: number, cuff?: string): DrawnPart => ({
  id,
  slot: "shoes",
  draw({ facing, shape, rect }) {
    const side = facing === "side";
    for (const leg of LEGS) {
      const z = side && leg === "legR" ? Z.legs - 3 : Z.shoes, x = legX(leg, side, 57);
      // 앞에서 보면 발목은 가늘고 발끝은 바깥으로 벌어진다.
      const [l, r] = side ? [2.2, 4.4] : leg === "legL" ? [4, 2.2] : [2.2, 4];
      shape(leg, color, [...legTube(leg, side, top, 53, 2.2, 2).slice(0, 3), [x + r, 55.4], [x + r, 58], [x - l, 58], [x - l, 55.4], ...legTube(leg, side, top, 53, 2.2, 2).slice(3)], { z });
      rect(leg, sole, Math.round(x - l), 57, l + r, 1, z);
      if (cuff) shape(leg, cuff, legTube(leg, side, top - 0.6, top + 1.6, 2.8), { z });
    }
  },
});
export const boots = shoes("shoes.boots", "#74503f", "#33242b", 50, "#8f6650");
export const canvasShoes = shoes("shoes.canvas", "#c4594f", "#f6ead2", 54.4);
export const rainBoots = shoes("shoes.rain", "#e2b24a", "#8a5d2c", 49.4, "#fbe6a4");
export const furBoots = shoes("shoes.fur", "#b98d66", "#5f4433", 51, "#fff6e6");
export const ribbonShoes = shoes("shoes.ribbon", "#7a3242", "#2c1c26", 54, "#e88fa0");

// ---- 안경 ----
const frames = (b: Brush, color: string, lens?: string) => {
  if (b.facing === "back") return;
  for (const x of b.facing === "front" ? [12, 17] : [17]) {
    b.dot("head", color, x, 13, 3);
    if (lens) b.dot("head", lens, x, 14, 3, 2);
    else { b.dot("head", color, x === 12 ? 12 : x + 2, 14, 1, 2); }
    b.dot("head", color, x, 16, 3);
  }
  if (b.facing === "front") b.dot("head", color, 15, 14, 2); else b.dot("head", color, 14, 14, 3);
};
export const roundGlasses: DrawnPart = { id: "glasses.round", slot: "glasses", draw: (b) => frames(b, "#7c5a3c") };
export const sunglasses: DrawnPart = { id: "glasses.sun", slot: "glasses", draw(b) { frames(b, "#17151f", "#2c2a3a"); if (b.facing !== "back") for (const x of b.facing === "front" ? [12, 17] : [17]) b.dot("head", "#77749c", x, 14); } };
export const monocle: DrawnPart = {
  id: "glasses.monocle", slot: "glasses",
  draw({ facing, dot }) {
    if (facing === "back") return;
    dot("head", "#cf9d43", 17, 13, 3); dot("head", "#cf9d43", 17, 16, 3); dot("head", "#cf9d43", 19, 14, 1, 2); dot("head", "#f5e3a4", 17, 13);
    dot("head", "#cf9d43", 20, 17, 1, 3);
  },
};

// ---- 모자 ----
export const hat = (id: string, draw: DrawnPart["draw"], open = false): DrawnPart => ({ id, slot: "hat", draw, open });

export const patrolCap = hat("hat.patrol", (b) => {
  const { facing, shape, rect } = b, side = facing === "side";
  shape("head", "#34508a", side ? [[12.6, 10], [15, 5.6], [24, 3.8], [33, 6.4], [34, 10], [32.6, 13], [14, 13]] : [[12.4, 9.6], [15, 5.6], [24, 3.6], [33, 5.6], [35.6, 9.6], [33.4, 13], [14.6, 13]], { soft: true, grain: "cloth" });
  shape("head", "#222c50", [[14, 11.8], [34, 11.8], [33.6, 15.4], [14.4, 15.4]]);
  rect("head", "#e9b659", 15, 12, 18, 1);
  if (facing === "back") return;
  shape("head", "#1c2340", side ? [[25, 14.6], [34, 14.4], [37.4, 16.6], [30, 17]] : [[14.6, 14.6], [33.4, 14.6], [31.4, 17.2], [16.6, 17.2]]);
  const x = side ? 29 : 22;
  rect("head", "#e9b659", x, 7, side ? 3 : 4, 4); rect("head", "#fff0b8", x + 1, 8, side ? 1 : 2, 1); rect("head", "#a8702f", x + 1, 10, side ? 1 : 2, 1);
});
/** 챙이 넓은 모자의 바탕 */
export const brimmed = (b: Brush, color: string, band: string, wide: number, top: number, tip = 0) => {
  const cx = b.facing === "side" ? 23.6 : 24;
  b.shape("head", color, [[cx - 7.6, 15], [cx - 7 + tip, top + 3], [cx - 4, top], [cx + 4, top], [cx + 7, top + 3], [cx + 7.8, 15]], { grain: "cloth" });
  b.shape("head", band, [[cx - 7.8, 11.6], [cx + 7.8, 11.6], [cx + 8, 14.4], [cx - 8, 14.4]]);
  b.shape("head", color, ellipse(cx, 15.4, wide, 2.5), { grain: "cloth", lift: 0.05 });
};
export const strawHat = hat("hat.straw", (b) => { brimmed(b, "#e0b35e", "#c4594f", 13.4, 6.4); for (let x = 13; x < 36; x += 4) b.rect("head", "#b9863f", x, 15, 2, 1); });
export const woolBeanie = hat("hat.beanie", (b) => {
  b.shape("head", "#b0505a", [[14, 15], [14.6, 9], [18, 5.6], [24, 4.4], [30, 5.6], [33.4, 9], [34, 15]], { soft: true, grain: "cloth" });
  b.shape("head", "#f6ead6", [[13.6, 12.6], [34.4, 12.6], [34.4, 16.6], [13.6, 16.6]], { grain: "cloth" });
  for (let x = 16; x < 33; x += 4) b.rect("head", "#f0c9a0", x, 9, 2, 1);
  b.shape("head", "#f6ead6", ellipse(24, 4, 3, 2.8));
});
export const mushroomHat = hat("hat.mushroom", (b) => {
  b.shape("head", "#c4513f", [[10.4, 14], [13, 7], [19, 3], [24, 2.2], [29, 3], [35, 7], [37.6, 14], [31, 16.4], [24, 17], [17, 16.4]], { soft: true });
  for (const [x, y, r] of [[17, 8, 2.1], [25, 5.4, 2.3], [31.6, 9.6, 1.9], [22.6, 11.6, 1.8], [14.4, 13, 1.3]] as const) b.shape("head", "#fff2dc", ellipse(x, y, r, r * 0.85), { cast: false });
  b.rect("head", "#f3ddc0", 15, 16, 18, 1);
});
export const wreath = (b: Brush, item: (x: number, y: number, i: number) => void) => (b.facing === "side" ? [[15, 15], [18.4, 13.4], [22, 12.6], [25.6, 12.8], [29, 13.8]] : [[14.6, 15.6], [17.4, 13.6], [20.6, 12.4], [24, 12], [27.4, 12.4], [30.6, 13.6], [33.4, 15.6]]).forEach(([x, y], i) => item(x!, y!, i));
export const laurel = hat("hat.laurel", (b) => wreath(b, (x, y, i) => { b.shape("head", "#dca744", [[x - 2, y + 1], [x, y - 2.6], [x + 2.2, y + 0.4], [x, y + 1.8]], { cast: i % 2 === 0, lift: 0.15 }); b.rect("head", "#fff0b8", Math.round(x), Math.round(y) - 1, 1, 1); }), true);
export const flowerCrown = hat("hat.flower-crown", (b) => wreath(b, (x, y, i) => { b.rect("head", "#6f9a5a", Math.round(x) - 2, Math.round(y) + 1, 4, 1); b.shape("head", ["#e88fa0", "#f6ead6", "#e9b659", "#a98ad0"][i % 4]!, ellipse(x, y, 2, 1.9)); b.rect("head", i % 4 === 2 ? "#a8513a" : "#f2c868", Math.round(x) - 1, Math.round(y) - 1, 1, 1); }), true);
export const bandana = hat("hat.bandana", (b) => {
  const { facing, shape, dot } = b, side = facing === "side";
  shape("head", "#a3285c", side ? [[14, 11], [24, 10], [32.6, 12], [32.4, 16], [24, 15.4], [14.4, 17]] : [[14.4, 12], [24, 10], [33.6, 12], [33.6, 16.4], [24, 14.8], [14.4, 16.4]], { grain: "cloth" });
  if (facing !== "back") { dot("head", "#1f8a84", side ? 18 : 20, 8, 1, 2); dot("head", "#d0962f", side ? 19 : 21, 8); }
  const knot: Point[] = [[15, 16], [12.4, 18], [11.4, 25], [15, 26.4], [16.4, 20]];
  shape("head", "#a3285c", facing === "back" ? mirror(knot) : knot, { grain: "cloth" });
}, true);
export const nightCap = hat("hat.night-cap", (b) => {
  const flip = b.facing === "side" ? -1 : 1, at = (x: number) => 24 + (x - 24) * flip;
  b.shape("head", "#4a5a94", [[14, 15], [15, 9], [21, 4.4], [28, 3.6], [35, 8], [37, 16], [34.6, 16.4], [32.4, 11], [34, 15]].map(([x, y]) => [at(x!), y!] as const), { grain: "cloth" });
  for (const [x, y] of [[19, 9], [25, 7], [29, 10]] as const) b.rect("head", "#ffe6a4", at(x), y, 1, 1);
  b.shape("head", "#f6ead6", [[13.6, 13], [34.4, 13], [34.4, 16.4], [13.6, 16.4]], { grain: "cloth" });
  b.shape("head", "#f6ead6", ellipse(at(36.4), 17.4, 2.3, 2.3));
});
export const featherHat = hat("hat.feather", (b) => {
  brimmed(b, "#4c6a58", "#d9a75a", 13, 6);
  const flip = b.facing === "back" ? -1 : 1, at = (x: number) => 24 + (x - 24) * flip;
  if (b.facing !== "side") b.shape("head", "#f4ead8", [[29, 13], [30, 7], [34.6, 2.4], [38.6, 3.6], [36, 8], [31.6, 12.6]].map(([x, y]) => [at(x!), y!] as const), { soft: true });
  else b.shape("head", "#f4ead8", [[19, 13], [15, 8], [10, 5.4], [8.4, 8], [12, 12], [17.6, 14]], { soft: true });
});
export const topHat = hat("hat.top", (b) => { brimmed(b, "#3b3548", "#8f2f3e", 11, 2.2, -0.6); if (b.facing !== "back") { const x = b.facing === "front" ? 28 : 27; b.rect("head", "#e9b659", x, 11, 2, 3); b.rect("head", "#fff0b8", x, 11, 1, 1); } });

// ---- 소품 ----
const accessory = (id: string, draw: DrawnPart["draw"], slot: DrawnPart["slot"] = "accessory"): DrawnPart => ({ id, slot, draw });
export const redScarf = accessory("accessory.scarf", ({ facing, shape }) => {
  const side = facing === "side", c = "#b8433f";
  shape("torso", c, side ? [[19.6, 27.6], [28.6, 27.6], [28.4, 31.4], [20, 31.4]] : [[18, 28], [30, 28], [30.4, 31], [24, 32.4], [17.6, 31]], { z: Z.head + 1, grain: "cloth" });
  shape("torso", c, facing === "front" ? [[26, 31], [29.6, 30.6], [30, 38.6], [26.6, 39]] : side ? [[17, 30], [20.6, 30], [17.6, 38], [14, 36.6]] : [[19, 30.6], [22.4, 31], [21.6, 39], [18, 38.6]], { z: Z.neck + 1, grain: "cloth" });
});
export const patrolLantern = accessory("accessory.lantern", ({ facing, shape, rect }) => {
  if (facing === "back") return;
  const x = facing === "front" ? 36 : 26;
  rect("armR", "#4a3436", x, 41, 1, 2, Z.hand + 1);
  shape("armR", "#6b4a3a", [[x - 2, 43], [x + 3, 43], [x + 3, 49], [x - 2, 49]], { z: Z.hand + 1 });
  rect("armR", "#ffd98b", x - 1, 44, 3, 4, Z.hand + 1); rect("armR", "#fff8dc", x, 45, 1, 2, Z.hand + 1);
}, "hand");
export const starCape = accessory("accessory.star-cape", (b) => {
  const { facing, shape, rect } = b, side = facing === "side", c = "#3a3f7a";
  const z = facing === "back" ? Z.cape : side ? Z.arm + 1 : Z.behind;
  shape("torso", c, side ? [[21, 29], [25, 28.8], [21.6, 36], [19, 50], [11.6, 49], [16.6, 34]] : [[18, 29], [30, 29], [34.4, 37], [38, 49], [31, 51], [24, 50], [17, 51], [10, 49], [13.6, 37]], { z, grain: "cloth", lift: facing === "front" ? -0.2 : 0 });
  for (const [x, y] of side ? [[17, 38], [14, 44], [17, 46]] : facing === "back" ? [[18, 36], [27, 38], [22, 42], [31, 45], [16, 46], [25, 47]] : [[12, 46], [35, 45], [13, 42]]) { rect("torso", "#ffe6a4", x!, y!, 1, 1, z + 0.5); }
  shape("torso", "#525aa4", side ? [[20.4, 28.2], [28, 28.2], [27.4, 31.4], [20.6, 31.8]] : [[17.4, 30.6], [20, 28.2], [28, 28.2], [30.6, 30.6], [27, 32], [21, 32]], { z: Z.neck, grain: "cloth" });
  if (facing === "front") rect("torso", "#ffe6a4", 23, 30, 2, 2, Z.neck + 1);
}, "back");
export const satchel = accessory("accessory.satchel", ({ facing, shape, rect }) => {
  const side = facing === "side";
  if (!side) { const strap: Point[] = [[19, 29.6], [20.8, 29.2], [31, 39.6], [29.6, 40.8]]; shape("torso", "#6b4433", facing === "front" ? strap : mirror(strap), { z: Z.coat + 3 }); }
  const x = side ? 21 : facing === "front" ? 26 : 15;
  shape("torso", "#a9704a", [[x, 38.6], [x + 7, 38.6], [x + 7, 45], [x, 45]], { z: Z.hand + 1 });
  shape("torso", "#c08a5e", [[x, 38.6], [x + 7, 38.6], [x + 6.4, 42], [x + 0.6, 42]], { z: Z.hand + 1 });
  rect("torso", "#f2c868", x + 3, 41, 1, 2, Z.hand + 1);
});
export const villageCat: SheetPart = { id: "accessory.cat", slot: "pet", sheet: "/parts/accessory.cat.png" };
