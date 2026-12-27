import { beast } from "./beasts";
import { hat, shoes, wreath } from "./gear";
import { held } from "./held";
import { band, bloom, bow, both, dome, ellipse, front, GOLD, INK, isBack, isSide, mirror, PALE, poly, star, wideHat, Z, type Brush, type DrawnPart, type Point } from "./sets/kit";
import { dressed, each, extra, mask } from "./splendor";
import { back } from "./wings";
import type { SheetPart } from "./sprite";

// 처음부터 있던 신발, 안경, 모자, 소품, 친구. 상자의 아이템과 나란히 서도 밀리지 않게 그린다.

// ---- 신발 ----
export const boots = dressed(shoes("shoes.boots", "#7c5340", "#33242b", 47.6, "#a8785a"), (b) => each(b, (leg, x) => {
  b.shape(leg, "#4c3230", [[x - 3, 51], [x + 3, 51], [x + 3, 52.6], [x - 3, 52.6]], { z: Z.shoes + 1, cast: false });
  if (!isBack(b)) b.shape(leg, GOLD, [[x + 0.2, 51.6], [x + 1.6, 51.6], [x + 1.6, 52.8], [x + 0.2, 52.8]], { z: Z.shoes + 1.1, cast: false });
}));
export const canvasShoes = dressed(shoes("shoes.canvas", "#c4494c", "#f6ead2", 51), (b) => each(b, (leg, x) => {
  b.shape(leg, "#fbf4e4", [[x - 3.4, 56.6], [x + 3.4, 56.6], [x + 3.6, 58], [x - 3.6, 58]], { z: Z.shoes + 0.5, cast: false });
  if (!isBack(b)) for (const y of [53]) b.shape(leg, "#fbf4e4", [[x - 1.4, y], [x + 1.4, y], [x + 1.4, y + 0.9], [x - 1.4, y + 0.9]], { z: Z.shoes + 1, cast: false });
  b.shape(leg, "#f6ead2", [[x - 2.6, 48.6], [x + 2.6, 48.6], [x + 2.4, 51], [x - 2.4, 51]], { z: Z.shoes - 0.5 });
}));
export const rainBoots = dressed(shoes("shoes.rain", "#eab440", "#8a5d2c", 46, "#fff0b8"), (b) => each(b, (leg, x) => {
  b.shape(leg, "#fff4cc", [[x - 1.9, 48.4], [x - 0.8, 48.4], [x - 0.8, 53], [x - 1.9, 53]], { z: Z.shoes + 1, cast: false });
  if (!isBack(b)) b.shape(leg, "#5c94c8", ellipse(x + 1, 51.4, 1.3, 1.5), { z: Z.shoes + 1 });
}));
export const furBoots = dressed(shoes("shoes.fur", "#b07c54", "#5f4433", 48), (b) => each(b, (leg, x) => {
  b.shape(leg, "#fff6e6", ellipse(x, 47.6, 4.4, 2.4), { z: Z.shoes + 1, grain: "hair" });
  if (!isBack(b)) for (const d of [-1.4, 1.6]) { b.shape(leg, "#5f4433", [[x + d * 0.3, 49.4], [x + d * 0.3 + 0.8, 49.4], [x + d, 52], [x + d - 0.7, 52]], { z: Z.shoes + 1.1, cast: false }); b.shape(leg, "#fff6e6", ellipse(x + d, 52.6, 1.1, 1.1), { z: Z.shoes + 1.2 }); }
}));
export const ribbonShoes = dressed(shoes("shoes.ribbon", "#8c2f48", "#2c1c26", 54), (b) => each(b, (leg, x) => {
  b.shape(leg, "#fbeef0", [[x - 2.4, 46.6], [x + 2.4, 46.6], [x + 2, 54], [x - 2, 54]], { z: Z.shoes - 0.5 });
  if (!isBack(b)) bow(b, leg, "#f09cb0", x, 54, 3, Z.shoes + 1, 0, "#fff0f4");
}));

export const goldGreaves = dressed(shoes("shoes.gold-greaves", "#c9963e", "#5f3d2b", 45, "#f3d684"), (b) => each(b, (leg, x) => {
  b.shape(leg, "#f0cc6c", [[x - 3.6, 47], [x, 43], [x + 3.6, 47], [x + 3, 53], [x, 55], [x - 3, 53]], { z: Z.shoes + 1, lift: 0.2 }); b.shape(leg, "#8c5a2c", [[x - 0.5, 45], [x + 0.5, 45], [x + 0.5, 53], [x - 0.5, 53]], { z: Z.shoes + 1.1, cast: false });
  if (!isBack(b)) b.shape(leg, "#c83c4c", ellipse(x, 47, 1.5, 1.7), { z: Z.shoes + 1.2 }); b.shape(leg, "#f0cc6c", [[x - 3.8, 55], [x + 3.8, 55], [x + 4.4, 57], [x - 4.4, 57]], { z: Z.shoes + 1.1 });
}));
export const glassHeels = dressed(shoes("shoes.glass-heels", "#a9cfe6", "#6f94bc", 54, "#eef8ff"), (b) => each(b, (leg, x) => {
  b.shape(leg, "#d8f0ff", [[x - 2.4, 43], [x + 2.4, 43], [x + 2.2, 54], [x - 2.2, 54]], { z: Z.shoes - 0.2, fade: { to: "#8cb8e0", from: 43, until: 55 } }); b.shape(leg, "#ffffff", [[x, 50.6], [x + 2, 53], [x, 55.4], [x - 2, 53]], { z: Z.shoes + 1 }); b.shape(leg, "#7cc4f4", ellipse(x, 53, 0.9, 1), { z: Z.shoes + 1.1, cast: false }); b.spark(leg, "#ffffff", Math.round((x * 2) / 3) - 2, 36, leg === "legL" ? 0 : 1);
}));
/** 꽃을 수놓고 코를 들어 올린 비단신 */
export const flowerShoes = dressed(shoes("shoes.kkotsin", "#d04c60", "#f6ead6", 53.4), (b) => each(b, (leg, x) => {
  b.shape(leg, "#fbf4e6", [[x - 2.6, 46], [x + 2.6, 46], [x + 2.4, 54], [x - 2.4, 54]], { z: Z.shoes - 0.2 }); const k = isSide(b) || leg === "legR" ? 1 : -1; b.shape(leg, "#4c9c84", [[x + k * 1.4, 55], [x + k * 5.4, 52.6], [x + k * 4.6, 57], [x + k * 1.4, 57]], { z: Z.shoes + 1, cast: false });
  if (!isBack(b)) b.shape(leg, "#ffd870", star(x - k * 0.6, 55.4, 2, 1.1), { z: Z.shoes + 1.1, cast: false });
}));
export const wingedBoots = dressed(shoes("shoes.winged-boots", "#9c6844", "#33242b", 46, GOLD), (b) => each(b, (leg, x) => {
  b.shape(leg, GOLD, [[x - 3, 51.6], [x + 3, 51.6], [x + 3, 53], [x - 3, 53]], { z: Z.shoes + 1, cast: false });
  const k = isSide(b) || leg === "legL" ? -1 : 1; for (const [u, v, y] of [[9.6, 41, 50], [8, 46, 52], [5.8, 50.4, 53.4]] as const) b.shape(leg, "#fbf6ea", [[x + k * 2, y], [x + k * 5, v + 1], [x + k * u, v], [x + k * (u - 1.4), v + 4], [x + k * 2.4, y + 2.4]], { z: Z.shoes + 2, soft: true, fade: { to: "#b8c4e4", from: 42, until: 54 } });
}));
export const ballet = dressed(shoes("shoes.ballet", "#f4a8bc", "#c86a84", 54.4), (b) => each(b, (leg, x) => {
  b.shape(leg, "#fdeef0", [[x - 2.2, 41], [x + 2.2, 41], [x + 2.2, 55], [x - 2.2, 55]], { z: Z.shoes - 0.2 }); for (const [y, d] of [[44, 1], [47, -1], [50, 1], [53, -1]] as const) b.shape(leg, "#f08ca8", [[x - 2.4, y + d], [x + 2.4, y - d], [x + 2.4, y - d + 1.3], [x - 2.4, y + d + 1.3]], { z: Z.shoes + 1, cast: false });
  if (!isBack(b)) bow(b, leg, "#f08ca8", x, 43, 2.8, Z.shoes + 1.2, 2.4);
}));

// ---- 안경 ----
/** 둥근 테 한 쌍. 렌즈에 빛이 비친다. */
const frames = (b: Brush, rim: string, lens: string, glint: string, solid = false) => {
  const s = isSide(b);
  for (const x of s ? [17] : [11, 17]) {
    if (solid) { b.dot("head", lens, x, 13, 4, 4); b.dot("head", glint, x + 1, 14, 1, 1); b.dot("head", glint, x, 15, 1, 1); }
    else { b.dot("head", rim, x, 13, 4); b.dot("head", rim, x, 17, 4); b.dot("head", rim, s || x > 12 ? x + 3 : x, 14, 1, 3); b.dot("head", glint, s || x > 12 ? x + 2 : x + 1, 14); }
  }
  if (solid) b.dot("head", rim, s ? 14 : 11, 13, s ? 7 : 10);
  else if (!s) b.dot("head", rim, 15, 15, 2);
  if (s) b.dot("head", rim, 14, 14, 3);
};
export const roundGlasses = mask("glasses.round", (b) => frames(b, "#a8743c", "#ffffff", "#f4fcff"));
export const sunglasses = mask("glasses.sun", (b) => frames(b, "#0e0c16", "#262438", "#8a88b8", true));
export const monocle = mask("glasses.monocle", (b) => {
  for (const [x, y, w, h] of [[17, 13, 3, 1], [17, 17, 3, 1], [16, 14, 1, 3], [20, 14, 1, 3]] as const) b.dot("head", GOLD, x, y, w, h);
  b.dot("head", PALE, 17, 13); b.dot("head", "#f4fcff", 18, 14);
  for (const [x, y] of [[20, 18], [21, 20], [20, 22], [19, 24]] as const) b.dot("head", y % 4 ? GOLD : PALE, isSide(b) ? x - 1 : x, y, 1, 1, Z.head + 2);
});
export const eyePatch = mask("glasses.eye-patch", (b) => {
  const s = isSide(b);
  b.shape("head", "#5a4668", s ? [[13, 13], [26, 18], [26, 19.8], [13, 15]] : [[14, 12.6], [27, 19], [27, 20.8], [14, 14.6]], { cast: false });
  b.dot("head", "#2c2234", 17, 13, 4, 3); b.dot("head", "#2c2234", 18, 16, 2, 1); b.dot("head", "#6a5478", 17, 13, 3, 1); b.dot("head", GOLD, 18, 14, 2, 1); b.dot("head", PALE, 18, 14);
});
export const chainGlasses = mask("glasses.gold-chain", (b) => {
  frames(b, GOLD, "#ffffff", "#f4fcff");
  for (const [x, y] of isSide(b) ? [[14, 15], [13, 17], [13, 19], [14, 21], [16, 22]] : [[10, 15], [9, 17], [9, 19], [10, 21], [21, 15], [22, 17], [22, 19], [21, 21]]) { b.dot("head", GOLD, x!, y!, 1, 1, Z.hat - 1); b.dot("head", PALE, x!, y! + 1, 1, 1, Z.hat - 1); }
});

// ---- 모자 ----
export const patrolCap = hat("hat.patrol", (b) => {
  const s = isSide(b), away = isBack(b);
  b.shape("head", "#34508a", s ? [[9.6, 9], [13, 3.4], [22, 0.4], [33, 1.4], [38, 6.4], [35, 12], [13, 13]] : [[8.6, 8], [13, 3], [24, -0.4], [35, 3], [39.4, 8], [35, 12.4], [13, 12.4]], { soft: true, cast: false });
  b.shape("head", "#5c7cc0", s ? [[12, 7], [16, 3.6], [24, 2], [30, 2.6], [24, 4], [16, 6.6]] : [[12, 6.6], [16, 3.6], [24, 1.6], [30, 2.6], [23, 4], [15, 6.6]], { z: Z.hat + 0.1, cast: false });
  b.shape("head", "#1f2a50", [[13.8, 10], [34.2, 10], [34.4, 14.4], [13.6, 14.4]], { z: Z.hat + 0.2, cast: false });
  for (let x = 14; x < 34; x += 3) b.shape("head", x % 2 ? "#e9ecf4" : GOLD, [[x, 11.4], [x + 1.6, 11.4], [x + 1.6, 13.2], [x, 13.2]], { z: Z.hat + 0.3, cast: false });
  if (away) return;
  b.shape("head", "#141a34", s ? [[24, 13.6], [34.6, 13.4], [40, 16.4], [33, 17.6], [25, 16.4]] : [[15, 13.8], [33, 13.8], [31.4, 16.2], [24, 17.2], [16.6, 16.2]], { z: Z.hat + 0.4, cast: false });
  b.shape("head", "#8c9cd0", s ? [[29, 14.4], [35, 14.4], [37, 15.6], [31, 15.4]] : [[17, 14.6], [25, 14.8], [24, 16], [18, 15.8]], { z: Z.hat + 0.5, cast: false });
  const x = s ? 29 : 24;
  b.shape("head", GOLD, star(x, 6.6, 4.4, 2.6, 6), { z: Z.hat + 0.6, lift: 0.15 }); b.shape("head", "#3f78c8", ellipse(x, 6.6, 1.7, 1.7), { z: Z.hat + 0.7, cast: false }); b.dot("head", "#ffffff", Math.round(x / 1.5) - 1, 4, 1, 1, Z.hat + 0.8);
});
export const strawHat = hat("hat.straw", (b) => {
  const s = isSide(b);
  wideHat(b, "#e6b95e", "#c4484c", 15.6, [[15, 11], [15.6, 4], [19, 1], [29, 1], [32.4, 4], [33, 11], [24, 12.4]], { droop: 1.4 });
  // 엮은 짚의 결과 삐져나온 올
  for (const [y, l, r] of [[3.4, 17, 31], [6, 16, 32]] as const) for (let x = l; x < r; x += 3) b.shape("head", (x + y) % 2 > 1 ? "#fbe09a" : "#b9863f", [[x, y], [x + 1.6, y], [x + 1.6, y + 1.2], [x, y + 1.2]], { z: Z.hat + 0.25, cast: false });
  for (const x of [9, 13, 17, 21, 25, 29, 33, 37]) b.shape("head", "#b9863f", [[x, 12.6], [x + 1.4, 12.6], [x + 1, 14.4], [x - 0.4, 14.4]], { z: Z.hat + 0.1, cast: false });
  const x = s ? 20 : isBack(b) ? 16 : 32; bloom(b, "head", "#fff6e4", x, 8.6, 4, Z.hat + 0.6, "#f0a83c"); b.shape("head", "#6f9a5a", [[x - 3, 11], [x - 7, 12.6], [x - 3.4, 13.4]], { z: Z.hat + 0.5 });
});
export const woolBeanie = hat("hat.beanie", (b) => {
  dome(b, "#b0485a", { top: 0.6, wide: 0.6, y: 13 });
  for (let x = 14; x < 34; x += 4) { b.shape("head", "#fbf0dc", [[x, 7.6], [x + 2, 5.4], [x + 4, 7.6], [x + 2, 9.6]], { z: Z.hat + 0.1, cast: false }); b.shape("head", "#b0485a", [[x + 1.2, 7.6], [x + 2, 6.8], [x + 2.8, 7.6], [x + 2, 8.4]], { z: Z.hat + 0.2, cast: false }); }
  b.shape("head", "#e8a85c", [[16.4, 3.6], [31.6, 3.6], [32.4, 4.8], [15.6, 4.8]], { z: Z.hat + 0.1, cast: false });
  b.shape("head", "#fbf0dc", [[12.8, 11], [24, 12.4], [35.2, 11], [35.4, 15.6], [24, 17], [12.6, 15.6]], { z: Z.hat + 0.3 });
  for (let x = 14; x < 35; x += 3) b.shape("head", "#d8c0a4", [[x, 11.6], [x + 1, 11.6], [x + 1, 16], [x, 16]], { z: Z.hat + 0.4, cast: false });
  b.shape("head", "#fbf0dc", ellipse(24, -1.6, 4.6, 4.2), { z: Z.hat + 0.5, grain: "hair" });
  // 귀마개와 땋은 끈
  if (isSide(b)) { b.shape("head", "#b0485a", [[18, 14], [25, 14], [23.6, 22], [20, 22]], { z: Z.hat + 0.2 }); b.shape("head", "#fbf0dc", ellipse(21.6, 26, 1.8, 2.2), { z: Z.hat + 0.2, grain: "hair" }); return; }
  both(b, "head", "#b0485a", [[12.4, 14], [16.4, 14], [15.6, 22.4], [12.4, 22]], { z: Z.hat + 0.2 }); both(b, "head", "#fbf0dc", [[13, 22], [14.8, 22], [14.4, 28], [13, 28]], { z: Z.hat + 0.1 }); both(b, "head", "#b0485a", ellipse(13.8, 29, 1.8, 1.8), { z: Z.hat + 0.3 });
});
export const mushroomHat = hat("hat.mushroom", (b) => {
  b.shape("head", "#f3ddc0", [[12, 13], [36, 13], [33.4, 17.6], [24, 18.6], [14.6, 17.6]], { z: Z.hat - 0.1 }); for (let x = 14; x < 35; x += 3) b.shape("head", "#c9a48c", [[x, 14], [x + 0.9, 14], [x + 0.6 + (24 - x) * 0.08, 18], [x + (24 - x) * 0.08, 18]], { cast: false });
  b.shape("head", "#cc4a3c", [[6.4, 13], [9.4, 5], [16, -0.6], [24, -2.4], [32, -0.6], [38.6, 5], [41.6, 13], [33, 15.4], [24, 16], [15, 15.4]], { soft: true, z: Z.hat + 0.1, fade: { to: "#8c2a44", from: 4, until: 16 } });
  for (const [x, y, r] of [[16, 5.4, 2.9], [26, 1.6, 2.7], [34, 7.4, 2.5], [24, 9, 2.6], [11.4, 11, 1.8], [31, 12.6, 1.5]] as const) b.shape("head", "#fff2dc", ellipse(isBack(b) ? 48 - x : x, y, r, r * 0.86), { z: Z.hat + 0.2 });
  // 꼭대기에 기어오르는 달팽이
  const x = isBack(b) ? 17 : 31; b.shape("head", "#a8c878", [[x - 4, -1.4], [x + 3.6, 0.4], [x + 5, -3], [x + 3.4, -2], [x - 3, -3]], { z: Z.hat + 0.3 }); b.shape("head", "#d8985c", ellipse(x - 0.6, -4.2, 3, 2.9), { z: Z.hat + 0.4 }); b.shape("head", "#8c5438", ellipse(x - 0.4, -4, 1.2, 1.2), { z: Z.hat + 0.5, cast: false });
});
export const nightCap = hat("hat.night-cap", (b) => {
  const k = isSide(b) || isBack(b) ? -1 : 1, at = (p: readonly Point[]): Point[] => { const q = p.map(([x, y]) => [24 + (x - 24) * k, y] as const); return k < 0 ? q.reverse() : q; };
  b.shape("head", "#46569c", at([[13, 13], [14.4, 6], [20, 0], [28, -1.6], [36, 2], [41, 10], [42, 20], [38.6, 20.4], [36, 12], [33, 8.4], [35, 13], [24, 15]]), { grain: "cloth", fade: { to: "#7c68b8", from: 4, until: 20 } });
  for (const [x, y, r] of [[19, 6, 2.2], [27, 3.4, 1.8], [33, 5.6, 1.6], [38.4, 13, 1.7]] as const) b.shape("head", "#ffe6a4", star(24 + (x - 24) * k, y, r), { z: Z.hat + 0.1, cast: false });
  b.shape("head", "#fbf4ea", [[12.6, 11], [24, 12.6], [35.4, 11], [35.6, 15.6], [24, 17.2], [12.4, 15.6]], { z: Z.hat + 0.2, grain: "hair" });
  b.shape("head", "#ffe6a4", star(24 + 16.6 * k, 23, 4.4, 2.2), { z: Z.hat + 0.3 }); b.spark("head", "#fffbe0", k > 0 ? 27 : 4, 13, 0);
});
export const bandana = hat("hat.bandana", (b) => {
  const s = isSide(b), k = isBack(b) ? -1 : 1, at = (p: readonly Point[]): Point[] => { const q = p.map(([x, y]) => [24 + (x - 24) * k, y] as const); return k < 0 ? q.reverse() : q; };
  b.shape("head", "#8c2a64", s ? [[13, 16], [13.6, 8], [19, 4.4], [26, 4.4], [32, 8], [33.4, 14], [24, 13.4]] : [[13.6, 14], [14, 8], [19, 4.4], [29, 4.4], [34, 8], [34.4, 14], [24, 12]], { grain: "cloth" });
  b.shape("head", "#e8b04c", s ? [[13, 13.4], [24, 11], [33.4, 12], [33.4, 14.4], [24, 13.6], [13, 16.6]] : [[13.6, 12], [24, 10], [34.4, 12], [34.4, 14.6], [24, 12.6], [13.6, 14.6]], { z: Z.hat + 0.1 });
  for (const [x, y] of [[18, 8], [24, 7], [30, 8]] as const) { b.shape("head", "#fbe6d0", ellipse(x, y, 1.5, 1.1), { z: Z.hat + 0.1, cast: false }); b.shape("head", "#3fa8a0", ellipse(x, y, 0.7, 0.6), { z: Z.hat + 0.2, cast: false }); }
  for (const [p, l] of [[[[14, 15], [6, 16], [1, 23], [4, 24], [10, 20], [15, 18]], 0], [[[14, 16], [9, 22], [8, 31], [11.6, 31], [13, 24], [16, 18]], -0.1]] as const) b.shape("head", "#8c2a64", at(p), { z: Z.hat - 0.1, grain: "cloth", lift: l, fade: { to: "#e8b04c", from: 18, until: 32 } });
  b.shape("head", "#b04488", ellipse(24 - 9.6 * k, 15.6, 2.4, 2.2), { z: Z.hat + 0.3 });
}, true);
export const laurel = hat("hat.laurel", (b) => {
  // 두 줄기의 잎이 이마 가운데의 보석을 향해 오른다.
  wreath(b, (x, y, i) => { const out = isSide(b) ? -1 : Math.sign(x - 24) || (i % 2 ? 1 : -1), h = 6.6 - Math.abs(x - 24) * 0.12;
    b.shape("head", "#c98a2c", [[x, y + 1.6], [x + out * 3.4, y - h * 0.35], [x + out * 3.8, y - h * 0.8], [x + out * 0.8, y - h * 0.4]], { z: Z.hat + 0.1 }); b.shape("head", "#f0c44c", [[x - 1.6, y + 1.6], [x + out * 0.4 - 1.4, y - h * 0.7], [x + out * 1.2, y - h], [x + out * 0.6 + 1.6, y - h * 0.5], [x + 1.6, y + 1.6]], { z: Z.hat + 0.2 + i * 0.01, lift: 0.18 }); });
  band(b, "#c98a2c", 12.4, 1.8, Z.hat);
  if (!isBack(b)) { const x = isSide(b) ? 29 : 24; b.shape("head", "#e0404c", ellipse(x, 13.4, 2.1, 2.3), { z: Z.hat + 0.5 }); b.dot("head", "#ffe0d8", Math.round(x / 1.5) - 1, 8, 1, 1, Z.hat + 0.6); }
  b.spark("head", "#fffbe0", 11, 4, 0); b.spark("head", "#fffbe0", 21, 5, 1);
}, true);
export const flowerCrown = hat("hat.flower-crown", (b) => {
  wreath(b, (x, y, i) => { b.shape("head", "#5f8f50", [[x - 4, y + 1], [x, y - 4.4], [x + 4, y + 1.4], [x, y + 3]], { z: Z.hat }); if (i % 2 === 0) bloom(b, "head", ["#f08ca4", "#fff4e8", "#f0b850", "#a88ae0"][(i / 2) % 4]!, x, y - 1, 3.6, Z.hat + 0.3, i % 4 ? "#c8783c" : "#ffe08a"); else b.shape("head", ["#e8607c", "#8fb8f0", "#fbe08c"][(i >> 1) % 3]!, ellipse(x, y - 1.4, 2, 1.9), { z: Z.hat + 0.2 }); });
  if (!isSide(b)) both(b, "head", "#5f8f50", [[13, 15], [15, 15], [13.6, 24], [12, 24]], { z: Z.hat - 0.1 });
}, true);
export const featherHat = hat("hat.feather", (b) => {
  wideHat(b, "#3f6a54", "#d9a24c", 16.4, [[14.8, 11], [15, 3], [21, 0.4], [24, 1.8], [28, 0], [33, 3], [33.2, 11], [24, 12.6]], { droop: 1 });
  const k = isBack(b) || isSide(b) ? -1 : 1, at = (p: readonly Point[]): Point[] => { const q = p.map(([x, y]) => [24 + (x - 24) * k, y] as const); return k < 0 ? q.reverse() : q; };
  b.shape("head", "#fbf4e6", at([[30, 11], [30, 3], [35, -5], [43, -10], [46, -7], [44, 0], [38, 7], [32.6, 12]]), { z: Z.hat + 0.5, soft: true, fade: { to: "#d8707c", from: 0, until: -11 } });
  b.shape("head", "#c9a888", at([[31, 11], [36, 1], [43, -7], [36.8, 1.6], [32, 11]]), { z: Z.hat + 0.6, cast: false });
  b.shape("head", "#d0505c", at([[29, 11], [26, 5], [25, -2], [28, -4], [31, 2], [32, 10]]), { z: Z.hat + 0.4, soft: true });
  if (!isBack(b)) { const x = isSide(b) ? 21 : 30; b.shape("head", "#e84c5c", ellipse(x, 10.8, 2.2, 2.2), { z: Z.hat + 0.8 }); b.dot("head", "#ffffff", Math.round(x / 1.5) - 1, 6, 1, 1, Z.hat + 0.9); }
});
export const topHat = hat("hat.top", (b) => {
  const s = isSide(b);
  b.shape("head", "#322c44", [[15.6, 12], [14.4, -4], [17, -6], [31, -6], [33.6, -4], [32.4, 12], [24, 13.4]], { z: Z.hat + 0.1 }); b.shape("head", "#5c5478", ellipse(24, -5.4, 9, 1.7), { z: Z.hat + 0.2, cast: false }); b.shape("head", "#7c7498", [[17, -2], [18.6, -2], [19, 7], [17.6, 7]], { z: Z.hat + 0.2, cast: false });
  b.shape("head", "#b0344c", [[15.2, 6], [24, 7.4], [32.8, 6], [32.4, 11], [24, 12.4], [15.6, 11]], { z: Z.hat + 0.3 });
  b.shape("head", "#322c44", [[7.6, 9], [12, 11.4], [36, 11.4], [40.4, 9], [38.4, 13.6], [30, 15.8], [24, 16.2], [18, 15.8], [9.6, 13.6]], { z: Z.hat + 0.4 });
  if (isBack(b)) return; const x = s ? 20 : 31; bow(b, "head", "#d84c60", x, 8.6, 4, Z.hat + 0.5, 0, GOLD); b.shape("head", "#fbf0dc", [[x, 6], [x - 3, -3], [x - 1, -9], [x + 2, -4], [x + 1.4, 6]], { z: Z.hat + 0.45, soft: true });
});
export const jokduri = hat("hat.jokduri", (b) => {
  b.shape("head", "#2c2440", [[14.6, 11], [16, 1.4], [20, -1.6], [28, -1.6], [32, 1.4], [33.4, 11], [24, 13]]);
  b.shape("head", "#c03a50", [[16.6, 1.8], [20.6, -2.4], [27.4, -2.4], [31.4, 1.8], [24, 5]], { z: Z.hat + 0.1 }); b.shape("head", "#4a9c8c", [[15, 8.6], [24, 10.4], [33, 8.6], [33.2, 10.6], [24, 12.4], [14.8, 10.6]], { z: Z.hat + 0.1, cast: false });
  if (!isBack(b)) for (const [x, c] of isSide(b) ? ([[22, "#f2c868"], [28, "#e85c78"]] as const) : ([[18, "#5fb8d0"], [24, "#f2c868"], [30, "#e85c78"]] as const)) { bloom(b, "head", c, x, 6.4, 2.8, Z.hat + 0.2, "#ffffff"); }
  b.shape("head", GOLD, [[21, -2], [27, -2], [26, -4.4], [22, -4.4]], { z: Z.hat + 0.2 }); b.shape("head", "#f08ca0", ellipse(24, -6.4, 2.8, 2.7), { z: Z.hat + 0.3 }); b.dot("head", "#ffffff", 15, -5, 1, 1, Z.hat + 0.4);
  if (!isBack(b)) for (const x of isSide(b) ? [21] : [9, 21]) for (let i = 0; i < 7; i++) b.dot("head", i % 3 === 2 ? "#e85c78" : i % 3 ? PALE : GOLD, x + (i === 6 ? 0 : 0), 8 + i, i % 3 === 2 ? 2 : 1, 1, Z.hat);
}, true);
export const plumeHelm = hat("hat.plume-helm", (b) => {
  const s = isSide(b), away = isBack(b);
  b.shape("head", "#cc3844", s ? [[31, 1], [28, -8], [18, -11], [7, -7], [0, 3], [-1, 16], [3, 24], [6, 14], [11, 6], [20, 3]] : away ? [[20, 4], [19, -8], [24, -12], [29, -8], [28.4, 14], [27, 30], [24, 34], [21, 30], [19.6, 14]] : [[20.4, 3], [17.6, -5], [19, -11], [24, -13.6], [29, -11], [30.4, -5], [27.6, 3]], { grain: "hair", soft: true, z: away ? Z.hat + 1 : Z.hat - 0.1, fade: { to: "#7c1c3c", from: away || s ? 4 : 0, until: away ? 34 : s ? 24 : 6 } });
  b.shape("head", "#b4bcd0", [[12.4, 17], [12.8, 8], [17.6, 3.4], [24, 1.8], [30.4, 3.4], [35.2, 8], [35.6, 17], [24, 15]], { soft: true, lift: 0.08 });
  b.shape("head", GOLD, s ? [[27, 2.4], [31, 4], [34, 14], [31, 14]] : [[22.4, 1], [25.6, 1], [25.4, 15.6], [22.6, 15.6]], { z: Z.hat + 0.2 });
  band(b, GOLD, 11.6, 2.8, Z.hat + 0.1); for (const x of [16, 20, 28, 32]) b.shape("head", "#7a4c24", ellipse(x, 13.8, 0.8, 0.8), { z: Z.hat + 0.2, cast: false });
  if (away) return;
  if (s) b.shape("head", "#98a2bc", [[16, 15], [24, 15], [25.6, 27], [20, 28], [16, 22]], { z: Z.hat + 0.1 }); else both(b, "head", "#98a2bc", [[12.4, 15], [16.4, 15.4], [18, 27], [14.4, 26], [12.2, 21]], { z: Z.hat + 0.1 });
  const x = s ? 30 : 24; b.shape("head", "#4a84d8", ellipse(x, 10.4, 1.9, 2.2), { z: Z.hat + 0.4 }); b.dot("head", "#e4f4ff", Math.round(x / 1.5) - 1, 6, 1, 1, Z.hat + 0.5);
});
export const moonPins = hat("hat.moon-pins", (b) => {
  const k = isBack(b) ? -1 : 1, x = 24 + ((isSide(b) ? 21 : 33) - 24) * k;
  const moon: Point[] = [[1, -9], [-5, -6.6], [-8, 0], [-5.4, 6.4], [1.4, 8.6], [6, 6], [1, 5], [-2.4, 0], [-1.4, -5]]; const m = moon.map(([u, v]) => [x + u * 0.86 * k, 8 + v * 0.86] as const);
  b.shape("head", "#f4cc6c", k < 0 ? m.reverse() : m, { lift: 0.18 }); b.shape("head", "#a8c4f8", star(x + 2.4 * k, 6.8, 3.4), { z: Z.hat + 0.2 }); b.shape("head", "#f0b0d4", star(x - 11 * k, 6, 2.8), { z: Z.hat + 0.2 });
  const X = Math.round((x + 1 * k) / 1.5); for (let i = 0; i < 8; i++) b.dot("head", i % 3 === 2 ? "#a8c4f8" : i % 3 ? "#fff0b8" : GOLD, X + (i > 4 ? 0 : 0), 10 + i, 1, 1, Z.hat + 0.1); b.shape("head", "#f4cc6c", star(X * 1.5 + 0.6, 28, 2.8), { z: Z.hat + 0.2 });
  b.spark("head", "#fffbe0", X + 2 * k, 1, 0); b.spark("head", "#e0ecff", X - 7 * k, 1, 1);
}, true);

// ---- 소품 ----
export const redScarf = extra("accessory.scarf", (b) => {
  const s = isSide(b), c = "#c23c40", z = Z.head + 1, w = isBack(b) ? 20 : 28;
  b.shape("torso", c, s ? [[18, 26.6], [29.6, 26.6], [29.6, 32], [19, 33]] : [[15.6, 28.6], [20, 26.6], [28, 26.6], [32.4, 28.6], [31, 32.6], [24, 34.4], [17, 32.6]], { z, grain: "cloth" });
  b.shape("torso", "#fbeedc", s ? [[22, 26.8], [24, 26.8], [24, 32.4], [22, 32.6]] : [[20, 27], [22, 27], [21.4, 33.6], [19.4, 33.2]], { z: z + 0.1, cast: false }); if (!s) b.shape("torso", "#fbeedc", [[27, 27], [28.6, 27], [29, 33.2], [27.2, 33.6]], { z: z + 0.1, cast: false });
  const x = s ? 15 : w - 2, tail = (x0: number, to: number, l: number) => { b.shape("torso", c, [[x0, 31], [x0 + 4.4, 31], [x0 + 5, to], [x0 - 0.6, to]], { z: z - 0.2, grain: "cloth", lift: l }); for (const y of [to - 6.4, to - 3]) b.shape("torso", "#fbeedc", [[x0 - 0.4, y], [x0 + 4.8, y], [x0 + 4.8, y + 1.5], [x0 - 0.4, y + 1.5]], { z: z - 0.1, cast: false }); for (let i = 0; i < 3; i++) b.shape("torso", c, [[x0 - 0.4 + i * 1.9, to], [x0 + 1 + i * 1.9, to], [x0 + 1 + i * 1.9, to + 2.2], [x0 - 0.4 + i * 1.9, to + 2.2]], { z: z - 0.1, cast: false }); };
  tail(x, 42, 0); if (!s) tail(x - 4, 39, -0.15);
});
export const satchel = extra("accessory.satchel", (b) => {
  const s = isSide(b), strap: Point[] = [[17.4, 30], [20, 28.8], [32, 40], [30, 41.6]];
  if (!s) b.shape("torso", "#5c3828", isBack(b) ? mirror(strap) : strap, { z: Z.coat + 3 });
  const x = s ? 19 : isBack(b) ? 11 : 27, z = Z.hand + 1;
  b.shape("torso", "#9c6240", [[x, 38], [x + 10, 38], [x + 10.6, 48], [x - 0.6, 48]], { z }); b.shape("torso", "#c88c5c", [[x - 0.6, 37.4], [x + 10.6, 37.4], [x + 9.6, 43], [x + 5, 44.4], [x + 0.4, 43]], { z: z + 0.1 });
  for (const d of [2, 7]) { b.shape("torso", "#5c3828", [[x + d - 0.6, 41], [x + d + 1, 41], [x + d + 1, 46], [x + d - 0.6, 46]], { z: z + 0.2, cast: false }); b.shape("torso", GOLD, [[x + d - 0.8, 43.6], [x + d + 1.2, 43.6], [x + d + 1.2, 45.4], [x + d - 0.8, 45.4]], { z: z + 0.3, cast: false }); }
  b.shape("torso", "#fbf0d4", [[x + 2, 35], [x + 5, 34], [x + 5.6, 38], [x + 2.6, 38]], { z: z - 0.1 }); b.shape("torso", "#5c94c8", star(x + 5, 40.4, 1.9), { z: z + 0.4, cast: false });
});
export const patrolLantern = held("accessory.lantern", 0, (h) => {
  h.line("#6a4434", 0, -1, 0, 15, 1.6); h.line(GOLD, 0, 15, 6, 17, 1.6); h.line(GOLD, 6, 17, 7.6, 14.6, 1.4);
  h.put("#4c3a4c", [[3.6, 13], [11.6, 13], [10, 15.4], [5.2, 15.4]]); h.put(GOLD, ellipse(7.6, 15.8, 1, 0.9)); h.put("#ffcf6c", [[4, 13], [11.2, 13], [11.2, 6], [4, 6]], { fade: { to: "#f0883c", from: 13, until: 5 } });
  h.put("#fff8d8", ellipse(7.6, 8.8, 1.7, 2.4), { cast: false }); for (const x of [4.2, 7.6, 11]) h.line("#4c3a4c", x, 6, x, 13, x === 7.6 ? 0.6 : 1, { cast: false }); h.put("#4c3a4c", [[3.4, 6.2], [11.8, 6.2], [10.8, 4.4], [4.4, 4.4]]);
});
export const starCape = back("accessory.star-cape", (b) => {
  const s = isSide(b), away = isBack(b), sway = [0, 0, 1.4, 0, -1.4, 0][b.frame]!, z = away ? Z.cape : s ? Z.arm + 1 : Z.behind;
  b.shape("torso", "#34397c", s ? [[20.6, 29], [25, 28.8], [22, 38], [21, 52], [13, 55], [4 + sway, 54], [9, 46], [15, 34]] : [[17, 29], [31, 29], [36, 36], [43 + sway, 53], [36, 56], [30, 54], [24, 57], [18, 54], [12, 56], [5 + sway, 53], [12, 36]], { z, grain: "cloth", fade: { to: "#7c5cb8", from: 36, until: 56 } });
  const at = s ? [[17, 38, 1.8], [13, 45, 2.2], [17, 50, 1.6], [10, 51, 1.5]] : [[14, 40, 1.7], [22, 36, 1.9], [31, 39, 1.8], [18, 47, 2.2], [27, 46, 1.6], [36, 48, 2], [11, 51, 1.7], [24, 52, 2]];
  for (const [x, y, r] of at) if (away || s || x! < 16 || x! > 33) b.shape("torso", "#ffe6a4", star(x!, y!, r!), { z: z + 0.1, cast: false });
  if (away) { b.shape("torso", "#ffe08a", [[25, 38], [20.6, 40], [20, 45], [23.6, 48], [28, 46.6], [24.6, 45], [23.6, 41.6]], { z: z + 0.1, cast: false }); }
  poly(b, "torso", "#5c64b8", s ? [[18.6, 27.6], [28.6, 27.6], [28.4, 32], [19, 33]] : [[14.6, 31.6], [19, 27.4], [29, 27.4], [33.4, 31.6], [27.6, 34], [20.4, 34]], Z.neck, { grain: "cloth" });
  if (front(b)) { b.shape("torso", GOLD, star(24, 32, 3.6), { z: Z.neck + 1 }); b.dot("torso", "#ffffff", 15, 21, 1, 1, Z.neck + 2); }
  b.spark("torso", "#fffbe0", s ? 7 : 6, 33, 0); b.spark("torso", "#fffbe0", s ? 11 : 25, 35, 1);
}, true);

// ---- 친구 ----
const flip = (rows: readonly string[], changes: Readonly<Record<number, string>>) => rows.map((r, i) => changes[i] ?? r);
const pup = ["            ", "  dd     dd ", " dddcccccddd", " ddcclccccdd", " ddckclckcdd", " dd clllc dd", "  dcllkllcd ", "   clprllc  ", " c rrryrrr  ", "ccc cllllc  ", " ccccllllcc ", "  ccccllccc ", "  ccccccccc ", "  ww cc ww  "];
export const honeyPup = beast("pet.puppy", -14, 25, { c: "#e0a458", d: "#a4663a", l: "#fbe4b4", k: INK, r: "#c43c44", y: "#ffd860", w: "#fff6e2", p: "#f08c94" }, pup, flip(pup, { 7: "   cllllc   ", 8: "  crrryrrr  ", 9: "c   cllllc  ", 10: "cc ccllllcc " }));
const bunny = ["  ww   ww  ", "  wpw wpw  ", "  wpw wpw  ", "  wpw wpw  ", "  wwwwwww  ", " wwwwwwwww ", " wkwwwwkws ", " wkwwpwkws ", " pwwwwwwps ", "  rrrrrrr  ", " ww rryrr  ", "wwwwwwwwss ", " wwwwwwwws ", "  www wwws "];
export const snowBunny = beast("pet.bunny", -14, 25, { w: "#fffaf6", s: "#cfc4dc", p: "#f0a0b0", k: "#3a2034", r: "#d0506c", y: "#ffd860" }, bunny, flip(bunny, { 0: "       ww  ", 1: " www  wpw  ", 2: "wwpww wpw  ", 3: "   ww wpw  ", 7: " wwwwpwwws " }));
const penguin = ["   nnnnnn   ", "  nnnnnnnn  ", " nnwwnnwwnn ", " nnwkwwkwnn ", " nnwwyywwnn ", " nnpwyywpnd ", " rrrrrrrrrr ", " nnrrrwwwnd ", "nnnwrrwwwnnd", "nnnwrwwwwnnd", "n nwwwwwwn d", "  nnwwwwnd  ", "   yyy yyy  "];
export const chubbyPenguin = beast("pet.penguin", -14, 26, { n: "#34467c", d: "#222c58", w: "#fbf6ee", y: "#f4ac40", k: INK, p: "#f4a8a8", r: "#d04c58" }, penguin, flip(penguin, { 7: " nnrrrwwwnd ", 8: " nnwrrwwwnd ", 9: " nnwrwwwwnd ", 10: " nnwwwwwwnd ", 12: "  yyy  yyy  " }));
const owl = ["     kk      ", "  nnnnnnnn   ", " nnnnnnnnnnn ", "   bbbbbb  g ", "  bwwbbwwb g ", "  wwkwwkww g ", "  wwkwwkww y ", "  bwwyywwb   ", " dbbbyybbbd  ", "ddblwllwlbdd ", "ddbllwwllbdd ", "ddblwllwlbdd ", " dbbllllbbd  ", "   yy  yy    "];
export const scholarOwl = beast("pet.owl", -15, 8, { b: "#98684a", d: "#5c3a34", l: "#d8a870", w: "#fff4dc", k: INK, y: "#f4b040", n: "#34406e", g: "#f0c860" }, owl, flip(owl, { 5: "  bbbbbbbb g ", 6: "  bkkbbkkb y ", 9: " dblwllwlbd  ", 10: "dbbllwwllbbd ", 11: "d blwllwlb d " }));
const dragon = [" y  y        ", " yy yy    rr ", " gggggg  rrdr", "gglggggg rdrr", "glkglkgg drr ", "glkglkggrdr  ", "ggggggggdr   ", " bbkkbbgg    ", "  ggggggg    ", "  gbbbbggg   ", " ggbbbbgggg  ", "  gbbbbgg ggy", "  gg  ggg  y "];
export const babyDragon = beast("pet.baby-dragon", -15, 6, { g: "#56b088", l: "#b4ecc0", b: "#fbe8a8", y: "#f4c04c", r: "#e8705c", d: "#a83c4c", k: INK }, dragon, flip(dragon, { 1: " yy yy       ", 2: " gggggg      ", 3: "gglggggg     ", 4: "glkglkgg     ", 5: "glkglkggrrrr ", 6: "ggggggggdrdrr", 7: " bbkkbbgg rdr" }));
const phoenix = ["     r y      ", "    ryoy r    ", "   ooyyyor    ", "  ooyyyyyo    ", " wokyyykyo rr ", " wokyyykyoorr ", "  oypbbpyooooy", "  royyyyyyoory", " rroyyyyyyorr ", "rrroowwwyooor ", " rrooowwoooo  ", "   roooooo or ", "     b  b   rr", "              "];
export const starPhoenix = beast("pet.fire-chick", -15, 6, { r: "#cc3c38", o: "#f48838", y: "#ffd058", w: "#fff6d0", k: INK, b: "#a85c28", p: "#ff9c80" }, phoenix, flip(phoenix, { 0: "    r  y      ", 4: "rwokyyykyo    ", 5: "rrokyyykyo rrr", 6: " rrypbbpyoorry", 8: "  royyyyyyoo  ", 9: "  roowwwyooo  ", 10: "   ooowwoooor " }));
const ghost = ["     wwwww   ", "   wwwwwwww  ", "  wwwwwwwwws ", " wwkkwwkkwws ", " wwkwwwkwwws ", " wwkkwwkkwws ", " wpwwrrwwpws ", "wwwwwrrwwwwss", "ww wwwwwww ss", "  wwwwwwwss  ", "   wwwwwss   ", "    wwsss    ", "     sd      ", "      dd     "];
export const littleGhost = beast("pet.ghost", -15, 6, { w: "#fbf8ff", s: "#c4bce4", d: "#988cc8", k: "#2a2040", p: "#f4a8bc", r: "#b8405c" }, ghost, flip(ghost, { 7: "  wwwrrwwwss ", 8: " wwwwwwwwsss ", 9: " w wwwwwss s ", 11: "    wsss     ", 12: "    dd       ", 13: "   d         " }));
const wisp = ["      d      ", "  d  dd   d  ", "     dbd     ", "    dbbd d   ", "   dbbbbdd   ", "  dbbllbbbd  ", " ddblllllbd  ", " dbllwwwllbd ", " dblwkwkwlbd ", " dblwkwkwlbd ", " dblpwwwplbd ", "  dbllwllbd  ", "   dbbbbbd   ", "    ddddd    "];
export const wispFlame = beast("pet.wisp", -15, 6, { d: "#3a68c0", b: "#62b0f0", l: "#b0ecff", w: "#f8ffff", k: "#1c2850", p: "#f0a0c0" }, wisp, flip(wisp, { 0: "    d        ", 1: "    dd  d    ", 2: " d  dbd      ", 3: "    dbbd     ", 4: "   ddbbbd  d " }));
const lepi = ["aa   aa", "aca aca", "aacbcaa", " aabaa ", " caback", "  a a  "].map((r) => r.replace("k", "c"));
const shut = [" a   a ", " ac ca ", " acbca ", " aabaa ", " cabac ", "  a a  "];
/** 둘레를 나는 큼직한 나비 떼 */
export const butterflies: DrawnPart = {
  id: "pet.butterflies", slot: "pet", moves: true,
  draw(b) {
    for (const [i, [x, y, a, c]] of ([[-9, 6, "#6cb4f4", "#d0f0ff"], [33, 11, "#f49cb8", "#ffe4ec"], [-11, 24, "#f8cc58", "#fff4c0"], [31, 27, "#a888ec", "#e8dcff"]] as const).entries()) {
      const art = (b.frame + i) % 2 ? shut : lepi, on = (u: number, v: number) => (art[v]?.[u] ?? " ") !== " ";
      for (let v = -1; v <= 6; v++) for (let u = -1; u <= 7; u++) { const key = art[v]?.[u] ?? " "; if (key !== " ") b.dot("float", key === "a" ? a : key === "c" ? c : INK, x + u, y + v, 1, 1, Z.accessory); else if (on(u - 1, v) || on(u + 1, v) || on(u, v - 1) || on(u, v + 1)) b.dot("float", INK, x + u, y + v, 1, 1, Z.accessory - 0.1); }
    }
  },
};
export const villageCat: SheetPart = { id: "accessory.cat", slot: "pet", sheet: "/parts/accessory.cat.png" };
