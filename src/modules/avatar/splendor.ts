import { LEGS, legTube } from "./body";
import { hat, shoes, wreath } from "./gear";
import { bothArms, cloak, epaulettes, GAUNTLET, outfit } from "./outfits";
import { ellipse, mirror, type Point } from "./shading";
import { Z, type Anchor, type Brush, type DrawnPart, type Paint } from "./sprite";

// 가장 공들인 옷, 모자, 소품. 몸 밖의 자리까지 넓게 쓴다. 좌표는 48x60 밑그림 기준이다.
const GOLD = "#e9b659", PALE = "#fff0b8", cloth = "cloth" as const;
export const isSide = (b: Brush) => b.facing === "side", front = (b: Brush) => b.facing === "front";
export const both = (b: Brush, anchor: Anchor, color: string, points: readonly Point[], paint?: Paint) => { b.shape(anchor, color, points, paint); if (!isSide(b)) b.shape(anchor, color, mirror(points), { ...paint, lift: (paint?.lift ?? 0) - 0.1 }); };
export const jewel = (b: Brush, color: string, x: number, y: number, z: number = Z.neck + 3) => { b.dot("torso", GOLD, x - 1, y - 1, 4, 4, z); b.dot("torso", color, x, y, 2, 2, z); b.dot("torso", "#ffffff", x, y, 1, 1, z); };
export const greaves = (b: Brush, color: string, from = 46) => { for (const leg of LEGS) b.shape(leg, color, legTube(leg, isSide(b), from, 54, 2.7, 2.3), { z: isSide(b) && leg === "legR" ? Z.legs - 3 : Z.shoes + 1 }); };
export const plate = (b: Brush, color: string) => b.shape("torso", color, isSide(b) ? [[20.6, 29.4], [27.4, 29.2], [28.4, 33], [26.8, 36.4], [21, 36.4]] : [[18.6, 29.6], [24, 30.6], [29.4, 29.6], [29.6, 34], [24, 37.4], [18.4, 34]], { z: Z.coat + 1, lift: 0.1 });
/** 겹겹이 솟은 어깨 갑옷 */
export const pauldron = (b: Brush, color: string, edge: string, spike = 0) => {
  if (isSide(b)) { b.shape("armL", color, ellipse(24, 31.4, 3.8, 3.4), { z: Z.arm + 2 }); return; }
  both(b, "armL", edge, [[20, 28], [14 - spike, 25 - spike], [9 - spike * 0.6, 31], [10, 35.4], [18.6, 35]], { z: Z.arm + 2 }); both(b, "armL", color, [[20, 28.6], [14.6 - spike * 0.7, 26.4 - spike * 0.7], [10.6 - spike * 0.4, 31], [11.2, 33.6], [18.6, 33.4]], { z: Z.arm + 2.5, lift: 0.12, cast: false });
};
/** 뒤에서 앞까지 넓게 끌리는 자락 */
export const train = (b: Brush, color: string, to: string, wide: number, z: number = Z.behind) => b.shape("torso", color, isSide(b) ? [[20, 34], [27, 34], [28 + wide * 0.4, 57], [18 - wide, 58], [13 - wide * 0.4, 48]] : [[19, 34], [29, 34], [33 + wide * 0.6, 46], [33 + wide, 58], [15 - wide, 58], [15 - wide * 0.6, 46]], { z: b.facing === "back" ? Z.coat + 0.5 : z, grain: cloth, fade: { to, from: 40, until: 60 } });
export const hemline = (b: Brush, color: string, wide: number, y = 57, step = 3) => { const [l, r] = isSide(b) ? [18 - wide, 28 + wide * 0.4] : [15 - wide, 33 + wide]; for (let x = l; x < r; x += step) b.shape("torso", color, [[x, y - 2], [x + step / 2, y + 1.4], [x + step, y - 2], [x + step / 2, y - 3.4]], { z: b.facing === "back" ? Z.coat + 1 : Z.behind + 1, cast: false }); };

export const frostQueen = outfit("outfit.frost-queen", {
  top: "#5f9ce0", sleeve: "#dcecfa", pants: "#c8d8ec", hem: 37, flare: 0, dress: true, skirt: { color: "#a8d0f4", hem: 53, flare: 7 },
  extra(b) {
    train(b, "#dceefc", "#7fb4ec", 7); hemline(b, "#ffffff", 7);
    if (!isSide(b)) { b.shape("torso", "#eaf6ff", [[21, 36], [27, 36], [30, 52.6], [24, 54], [18, 52.6]], { z: Z.coat, fade: { to: "#8fc0f0", from: 40, until: 56 } }); for (const [x, y] of [[15, 27], [14, 31], [17, 31], [15, 34]] as const) b.dot("torso", "#5f9ce0", x, y, 1, 1, Z.coat + 1); }
    // 얼음 결정 깃
    both(b, "torso", "#c8e8ff", isSide(b) ? [[20, 30], [14, 20], [18, 22], [18, 16], [22, 28]] : [[20, 30], [8, 23], [13, 23.4], [11, 16], [17, 22], [18, 27]], { z: b.facing === "back" ? Z.neck + 3 : Z.neck - 1, lift: 0.3 });
    if (front(b)) jewel(b, "#4f8ce8", 15, 20); b.shape("torso", GOLD, isSide(b) ? [[20.2, 35], [27.6, 35], [27.6, 36.6], [20.2, 36.6]] : [[18.8, 34.6], [24, 37], [29.2, 34.6], [29.2, 36], [24, 39], [18.8, 36]], { z: Z.coat + 2 });
  },
});
export const sunEmperor = outfit("outfit.sun-emperor", {
  top: "#fbf0d8", sleeve: "#c8404a", pants: "#8a2c3c", inner: "#c8404a", trim: GOLD, belt: "#b8842c", hem: 50, flare: 3,
  extra(b) {
    train(b, "#c8404a", "#7a1f3c", 6); hemline(b, GOLD, 6, 57, 4);
    pauldron(b, "#f2c45c", "#a8702f", 2); if (front(b)) { b.shape("torso", GOLD, [[21, 28], [24, 32], [27, 28], [30, 30], [24, 38.4], [18, 30]], { z: Z.neck + 1, lift: 0.15 }); jewel(b, "#e84a3c", 15, 21); for (const y of [27, 29, 31]) b.dot("torso", GOLD, 15, y, 2, 1, Z.coat + 2); }
    if (b.facing === "back") { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.shape("torso", GOLD, [[24 + Math.cos(a - 0.2) * 3.4, 45 + Math.sin(a - 0.2) * 3.4], [24 + Math.cos(a) * 7, 45 + Math.sin(a) * 7], [24 + Math.cos(a + 0.2) * 3.4, 45 + Math.sin(a + 0.2) * 3.4]], { z: Z.coat + 2, cast: false }); } b.shape("torso", PALE, ellipse(24, 45, 3.2, 3.2), { z: Z.coat + 3 }); }
  },
});
export const voidKnight = outfit("outfit.void-knight", {
  top: "#3a3456", sleeve: "#2c2744", pants: "#2a2440", collar: "#5a4c84", belt: "#6a4aa0", hem: 43, flare: 1.6,
  extra(b) {
    b.shape("torso", "#5a2c84", isSide(b) ? [[21, 30], [14, 40], [8, 58], [12, 54], [15, 58], [19, 53], [24, 34]] : [[16, 29], [32, 29], [40, 44], [45, 58], [38, 53], [34, 58], [29, 53], [24, 58], [19, 53], [14, 58], [10, 53], [3, 58], [8, 44]], { z: b.facing === "back" ? Z.cape : Z.behind, grain: cloth, fade: { to: "#24183c", from: 36, until: 58 } });
    plate(b, "#544a7c"); pauldron(b, "#6a5c9c", "#2a2440", 4); bothArms(b, "#544a7c", GAUNTLET, Z.hand + 1); greaves(b, "#544a7c");
    both(b, "torso", "#463c6c", isSide(b) ? [[20, 38], [28, 38], [28, 46], [23, 48], [19, 45]] : [[18.4, 37], [23, 38], [22, 47], [17, 48], [15.4, 43]], { z: Z.coat + 1 });
    if (front(b)) { b.dot("torso", "#e070ff", 15, 21, 2, 3, Z.neck + 2); b.dot("torso", "#ffd8ff", 15, 21, 1, 1, Z.neck + 2); for (const x of [13, 18]) b.dot("torso", "#c060f0", x, 23, 1, 1, Z.neck + 2); }
  },
});
export const phoenixRobe = outfit("outfit.phoenix-robe", {
  top: "#d8482c", sleeve: "#f09a3c", pants: "#7a2434", inner: "#ffe0a0", trim: "#ffd060", collar: "#f8c04c", belt: "#8a2438", hem: 48, flare: 3.4,
  extra(b) {
    // 꼬리깃처럼 갈라진 뒷자락
    const plumes = isSide(b) ? [[17, 58, 3], [11, 57, 3], [6, 53, 3]] : [[24, 59, 3.4], [16, 58.4, 3.4], [32, 58.4, 3.4], [8, 56, 3.2], [40, 56, 3.2], [2, 51, 3], [46, 51, 3]], z = b.facing === "back" ? Z.cape : Z.behind;
    plumes.forEach(([x, y, w], i) => { b.shape("torso", i % 2 ? "#e8702c" : "#c8382c", [[22, 34], [26, 34], [x! + w!, y! - 6], [x!, y! + 1], [x! - w!, y! - 6]], { z: z - i * 0.1, grain: "hair" }); b.shape("torso", "#ffd868", ellipse(x!, y! - 5, 2, 2.2), { z: z + 0.3 }); b.shape("torso", "#3f94b8", ellipse(x!, y! - 5, 0.9, 1), { z: z + 0.4, cast: false }); });
    bothArms(b, "#d8482c", [[17.6, 31], [9.6, 37], [4.6, 46], [10, 44.6], [13, 48], [18.8, 37]], Z.arm + 1); bothArms(b, "#ffd060", [[6, 43], [4.6, 46], [10, 44.6], [13, 48], [14, 45]], Z.arm + 1.5);
    if (front(b)) jewel(b, "#ffb030", 15, 20);
  },
});
export const swatGear = outfit("outfit.swat", {
  top: "#2f3a52", sleeve: "#3d4a66", pants: "#28304a", collar: "#1f2638", belt: "#1f2638", hem: 40, flare: 0.2,
  extra(b) {
    plate(b, "#1f2638"); pauldron(b, "#4a5878", "#1f2638"); bothArms(b, "#1f2638", GAUNTLET, Z.hand + 1); greaves(b, "#1f2638", 48);
    for (const x of isSide(b) ? [15] : [12, 17]) { b.dot("torso", "#55648a", x, 22, 3, 2, Z.coat + 2); b.dot("torso", "#7f8fb4", x, 22, 3, 1, Z.coat + 2); }
    if (front(b)) { b.dot("torso", "#8ff0f4", 14, 19, 4, 1, Z.neck + 2); b.dot("torso", "#58c8d8", 13, 20, 1, 1, Z.neck + 2); b.dot("torso", "#58c8d8", 18, 20, 1, 1, Z.neck + 2); }
    if (b.facing === "back") { b.dot("torso", "#f4f0e0", 12, 21, 8, 3, Z.coat + 2); for (const x of [13, 15, 17]) b.dot("torso", "#1f2638", x, 22, 1, 1, Z.coat + 3); }
    b.shape("legL", "#4a5878", [[17, 42], [21.6, 42], [21, 47], [16.6, 47]], { z: Z.shoes + 2 });
  },
});
export const emeraldGown = outfit("outfit.emerald-gown", {
  top: "#1f7c64", sleeve: "#f0e4c8", pants: "#d8b48c", hem: 37, flare: 0, puff: true, dress: true, skirt: { color: "#2a9474", hem: 53, flare: 7.6 },
  extra(b) {
    train(b, "#2a9474", "#135048", 6); hemline(b, GOLD, 6, 57, 4);
    if (!isSide(b)) { b.shape("torso", "#f4e8cc", [[21.4, 35], [26.6, 35], [31, 53], [24, 54.4], [17, 53]], { z: Z.coat, grain: cloth }); for (const y of [40, 45, 50]) { const w = (y - 34) * 0.32; b.shape("torso", GOLD, [[24 - w, y], [24, y + 2.4], [24 + w, y], [24, y + 1]], { z: Z.coat + 1, cast: false }); } }
    both(b, "torso", "#1f7c64", isSide(b) ? [[20, 35], [27, 35], [28, 42], [18, 43]] : [[22, 35], [14, 38], [11, 45], [18, 46], [22, 40]], { z: Z.coat + 2, grain: cloth });
    if (front(b)) { b.shape("torso", GOLD, [[20, 28.6], [28, 28.6], [24, 33.4]], { z: Z.neck + 1 }); jewel(b, "#3fd09c", 15, 20); }
    if (b.facing === "back") { both(b, "torso", GOLD, [[24, 35.6], [16, 31.6], [15, 38.6]], { z: Z.coat + 3 }); }
  },
});
export const moonPriest = outfit("outfit.moon-priest", {
  top: "#f4f0f8", sleeve: "#f4f0f8", pants: "#5a5a94", inner: "#6a78c0", trim: "#b8c0e8", collar: "#c8d0f0", belt: "#5f6cb8", hem: 52, flare: 4.4,
  extra(b) {
    bothArms(b, "#f4f0f8", [[17.6, 31], [10, 37], [6.4, 46], [14.6, 47.4], [18.8, 37]], Z.arm + 1); bothArms(b, "#6a78c0", [[7, 43.6], [15, 45.4], [14.6, 47.6], [6.2, 46.2]], Z.arm + 1.5);
    b.shape("torso", "#5f6cb8", isSide(b) ? [[19.6, 28], [28, 28], [28.4, 34], [18.6, 35]] : [[14, 33], [18, 28], [30, 28], [34, 33], [28, 35], [24, 38.6], [20, 35]], { z: Z.neck, grain: cloth });
    if (!isSide(b)) { b.shape("torso", "#f8dc8c", [[24, 29.6], [27, 32], [24, 35.4], [25.4, 32]], { z: Z.neck + 2 }); for (const x of [14, 17]) b.dot("torso", "#f8dc8c", x, 27, 1, 8, Z.coat + 1); }
  },
});
export const samuraiPlate = outfit("outfit.samurai", {
  top: "#a83440", sleeve: "#3a3450", pants: "#3a3450", inner: "#2a2438", trim: GOLD, belt: "#e8dcc0", hem: 40, flare: 1,
  extra(b) {
    // 끈으로 엮은 치마 갑옷과 넓은 어깨판
    for (const [i, y] of [38, 42, 46].entries()) both(b, "torso", i % 2 ? "#8a2838" : "#b83c46", isSide(b) ? [[19 - i * 0.5, y], [28 + i * 0.5, y], [28.6 + i * 0.5, y + 4], [18.4 - i * 0.5, y + 4]] : [[17.6 - i * 0.9, y], [23.4, y], [23, y + 4], [16.8 - i, y + 4]], { z: Z.coat + 1 + i * 0.1 });
    for (const [i, y] of [28, 31.4, 34.8].entries()) { if (isSide(b)) b.shape("armL", i % 2 ? "#8a2838" : "#c04450", [[20.6, y], [27, y], [27.4, y + 3.4], [20.2, y + 3.4]], { z: Z.arm + 2 }); else both(b, "armL", i % 2 ? "#8a2838" : "#c04450", [[19 - i, y - 0.6], [11 - i * 1.4, y + 1], [10 - i * 1.4, y + 4.4], [18 - i, y + 3]], { z: Z.arm + 2 }); }
    if (front(b)) { for (const y of [20, 22]) b.dot("torso", GOLD, 13, y, 6, 1, Z.coat + 2); jewel(b, "#f0e0b0", 15, 18, Z.neck + 1); } greaves(b, "#8a2838", 48);
  },
});
export const astronaut = outfit("outfit.astronaut", {
  top: "#eef0f4", sleeve: "#eef0f4", pants: "#dce0ea", trim: "#e8743c", belt: "#8a94b0", hem: 41, flare: 1.2, puff: true,
  extra(b) {
    b.shape("torso", "#b8c0d4", isSide(b) ? [[19, 26.6], [29, 26.6], [29, 30], [19, 30]] : [[17, 27], [31, 27], [32, 30.4], [24, 32], [16, 30.4]], { z: Z.neck, soft: true });
    if (b.facing === "back") { b.shape("torso", "#cdd4e2", [[16, 29], [32, 29], [33, 41], [15, 41]], { z: Z.cape }); for (const [x, c] of [[12, "#e8743c"], [18, "#4f9ce0"]] as const) b.dot("torso", c, x, 21, 2, 4, Z.cape + 1); }
    if (front(b)) { b.dot("torso", "#7f8ab0", 13, 22, 6, 4, Z.coat + 1); for (const [x, c] of [[14, "#f0503c"], [16, "#58d0a0"]] as const) b.dot("torso", c, x, 23, 1, 1, Z.coat + 2); b.dot("torso", "#8fe4f8", 14, 24, 4, 1, Z.coat + 2); }
    if (isSide(b)) b.shape("torso", "#cdd4e2", [[14, 29], [20, 29], [20, 40], [14, 40]], { z: Z.arm + 1 }); bothArms(b, "#e8743c", [[13, 34], [17.4, 36], [16.6, 37.8], [12, 35.8]]);
  },
});
export const racerSuit = outfit("outfit.racer", {
  top: "#f0ece4", sleeve: "#d8403c", pants: "#d8403c", collar: "#2a2c40", belt: "#2a2c40", hem: 40, flare: 0,
  extra(b) {
    if (isSide(b)) { b.rect("torso", "#d8403c", 20, 31, 8, 2, Z.coat + 1); return; }
    b.shape("torso", "#d8403c", [[18.6, 30], [21, 29], [27.4, 38], [24.4, 38]], { z: Z.coat + 1 }); b.shape("torso", "#2a2c40", [[22, 29], [23.4, 29], [29, 36.6], [28.6, 38]], { z: Z.coat + 1, cast: false });
    for (const leg of LEGS) for (const y of [30, 32, 34]) b.dot(leg, y % 4 ? "#f0ece4" : "#2a2c40", leg === "legL" ? 12 : 18, y, 1, 2, Z.legs + 1); b.dot("torso", "#f8c840", 13, 24, 2, 2, Z.coat + 2);
  },
});
export const chefCoat = outfit("outfit.chef", { top: "#fbf6ec", sleeve: "#fbf6ec", pants: "#4a5068", collar: "#d8485a", belt: "#fbf6ec", trim: "#d8dce4", hem: 45, flare: 2, extra(b) { if (front(b)) for (const y of [21, 23, 25]) for (const x of [14, 17]) b.dot("torso", GOLD, x, y, 1, 1, Z.coat + 2); b.shape("torso", "#d8485a", isSide(b) ? [[20, 28], [28, 28], [27, 32]] : [[19, 28], [29, 28], [26, 31], [27.6, 35], [24, 32], [20.4, 35], [22, 31]], { z: Z.neck + 1, grain: cloth }); } });
export const chiefCoat = outfit("outfit.chief", {
  top: "#24365e", sleeve: "#24365e", pants: "#1e2a4a", inner: "#f4efe2", collar: "#34508a", belt: "#e8dcc0", trim: GOLD, hem: 51, flare: 3.4,
  extra(b) {
    epaulettes(b, GOLD); bothArms(b, GOLD, [[12, 37.6], [16.4, 40], [15.6, 41.4], [11, 39.2]]); if (front(b)) { b.dot("torso", "#2c2434", 15, 20, 2, 6, Z.coat + 2); for (const y of [27, 29, 31]) for (const x of [12, 19]) b.dot("torso", GOLD, x, y, 1, 1, Z.coat + 2); for (const [x, c] of [[11, "#d0485a"], [12, "#58a0c8"], [13, "#f2c868"]] as const) b.dot("torso", c, x, 22, 1, 2, Z.coat + 3); b.shape("torso", GOLD, [[28.4, 30], [29.6, 32], [32, 32.4], [30, 34], [30.4, 36.4], [28.4, 35], [26.4, 36.4], [27, 34], [25, 32.4], [27.4, 32]], { z: Z.neck + 2 }); }
    if (!isSide(b)) both(b, "torso", GOLD, [[19, 30], [13, 36], [18, 39], [18.6, 37.6], [15, 35.6], [20, 31.4]], { z: Z.coat + 3, cast: false }); cloak(b, "#1c2848", 54, GOLD);
  },
});
export const tigerHanbok = outfit("outfit.tiger-hanbok", {
  top: "#ee9a34", sleeve: "#ee9a34", pants: "#3f7484", collar: "#fff6e4", hem: 47, flare: 3.4,
  extra(b) {
    bothArms(b, "#fff6e4", [[11, 38], [16.4, 40.4], [15.4, 43], [9.6, 40.8]]);
    // 호랑이 줄무늬와 붉은 술띠
    const marks = isSide(b) ? [[13, 21, 3], [16, 24, 3], [13, 28, 3], [17, 30, 2]] : [[12, 21, 3], [18, 22, 3], [11, 28, 3], [18, 28, 3], [13, 30, 2], [17, 31, 2]]; for (const [x, y, w] of marks) { b.dot("torso", "#4a2c2c", x!, y!, w, 1, Z.coat + 1); b.dot("torso", "#4a2c2c", x! + 1, y! + 1, 1, 1, Z.coat + 1); }
    if (!isSide(b)) { both(b, "armL", "#4a2c2c", [[14.6, 32], [18, 33.4], [17.4, 34.6], [14, 33.2]], { z: Z.arm + 1, cast: false }); }
    b.shape("torso", "#c0384c", isSide(b) ? [[20, 34], [28, 34], [28, 36.4], [20, 36.4]] : [[18.6, 34], [29.4, 34], [29.4, 36.4], [18.6, 36.4]], { z: Z.coat + 2 });
    if (front(b)) { b.shape("torso", "#c0384c", [[24, 36], [26.6, 36], [28, 47], [25.4, 47]], { z: Z.coat + 3 }); b.shape("torso", "#fff6e4", [[20.4, 28.4], [22, 28.2], [26, 33], [24.4, 34]], { z: Z.neck + 1 }); }
  },
});
export const mermaidDress = outfit("outfit.mermaid", {
  top: "#e88aa8", sleeve: "#f3c48f", pants: "#3f9ca8", hem: 34, flare: 0, dress: true, skirt: { color: "#3fa4b0", hem: 50, flare: 2.4 },
  extra(b) {
    const s = isSide(b); for (let y = 0; y < 5; y++) for (let i = 0; i < (s ? 3 : 4); i++) b.shape("torso", y % 2 ? "#4cbcc0" : "#7fdccc", ellipse((s ? 20.4 : 18.6) + i * 3.2 + (y % 2 ? 1.4 : 0), 37 + y * 3, 1.8, 1.6), { z: Z.coat + y * 0.02, cast: true, lift: 0.1 - y * 0.06 });
    // 지느러미처럼 퍼지는 밑단
    b.shape("torso", "#8f7ce0", s ? [[20, 48], [28, 48], [35, 58], [28, 55], [24, 58], [18, 55], [11, 58]] : [[18, 48], [30, 48], [36, 52], [44, 58], [33, 56], [24, 59], [15, 56], [4, 58], [12, 52]], { z: Z.coat + 1, fade: { to: "#f0a8d8", from: 49, until: 59 } });
    if (front(b)) for (const x of [21, 27]) b.shape("torso", "#f4a8bc", ellipse(x, 31.6, 3, 2.4), { z: Z.coat + 1 }); for (const x of s ? [14, 17] : [12, 15, 18]) b.dot("torso", "#fff4e4", x, 23, 1, 1, Z.coat + 3);
  },
});
export const harlequin = outfit("outfit.harlequin", {
  top: "#7c3f9c", sleeve: "#e8b44c", pants: "#3a2c54", trim: "#f4ecd8", collar: "#f4ecd8", hem: 42, flare: 2.6, puff: true,
  extra(b) {
    if (!isSide(b)) for (const [x, y, c] of [[21, 33, "#e8b44c"], [27, 33, "#c8405c"], [24, 37, "#4fa89c"], [20, 40, "#c8405c"], [28, 40, "#e8b44c"]] as const) b.shape("torso", c, [[x, y - 3], [x + 2.2, y], [x, y + 3], [x - 2.2, y]], { z: Z.coat + 1, cast: false });
    const n = isSide(b) ? 4 : 6; for (let i = 0; i < n; i++) b.shape("torso", i % 2 ? "#f4ecd8" : "#fffaf0", ellipse((isSide(b) ? 20 : 16) + i * (isSide(b) ? 2.6 : 3.2), 29.6 + Math.sin((i / (n - 1)) * Math.PI) * 1.6, 2.4, 2), { z: Z.neck + 1 });
  },
});

// ---- 모자와 머리 장식 ----
export const rise = (b: Brush, color: string, peaks: readonly (readonly [x: number, h: number, w: number])[], y: number, paint?: Paint) => { for (const [x, h, w] of peaks) b.shape("head", color, [[x - w, y], [x - w * 0.6, y - h * 0.6], [x, y - h], [x + w * 0.6, y - h * 0.6], [x + w, y]], { z: Z.hat, ...paint }); };
export const flameCrown = hat("hat.flame-crown", (b) => {
  rise(b, "#c8382c", [[14, 9, 3], [34, 9, 3], [18.6, 14, 3.4], [29.4, 14, 3.4], [24, 19, 4]], 12); rise(b, "#ffb43c", [[14.4, 5, 1.7], [33.6, 5, 1.7], [18.8, 9, 2], [29.2, 9, 2], [24, 13, 2.4]], 12, { cast: false, fade: { to: "#fff0a8", from: 4, until: 13 } });
  b.shape("head", "#5a2430", [[13.6, 10], [24, 12], [34.4, 10], [34, 13], [24, 15], [14, 13]]); if (b.facing !== "back") for (const x of isSide(b) ? [18] : [11, 15, 20]) { b.dot("head", "#ffb43c", x, 8, 2, 2, Z.hat + 1); b.dot("head", "#fff0c0", x, 8, 1, 1, Z.hat + 1); }
}, true);
export const frostCrown = hat("hat.frost-crown", (b) => {
  rise(b, "#5f9ce8", [[13.6, 11, 2], [34.4, 11, 2], [17, 8, 2], [31, 8, 2], [20, 15, 2.2], [28, 15, 2.2], [24, 21, 2.8]], 12); for (const [x, h] of [[13.2, 10], [34, 10], [19.6, 14], [27.6, 14], [23.4, 20]] as const) b.shape("head", "#e4f6ff", [[x - 1.4, 11.6], [x + 0.4, 12 - h], [x + 0.4, 11.6]], { cast: false, lift: 0.3 });
  b.shape("head", "#c8d8f4", [[13.4, 10.4], [24, 12.4], [34.6, 10.4], [34.2, 12.8], [24, 14.8], [13.8, 12.8]]); if (b.facing !== "back") b.dot("head", "#3f7ce0", isSide(b) ? 18 : 15, 8, 2, 2, Z.hat + 1);
}, true);
export const starCrown = hat("hat.star-crown", (b) => { b.shape("head", GOLD, [[13.8, 11], [24, 13], [34.2, 11], [34, 12.8], [24, 15], [14, 12.8]]); if (b.facing !== "back") { const x = isSide(b) ? 28 : 24; b.shape("head", "#fbd45c", [[x, 5.4], [x + 1.6, 9.4], [x + 5.6, 9.8], [x + 2.4, 12.4], [x + 3.4, 16.4], [x, 14], [x - 3.4, 16.4], [x - 2.4, 12.4], [x - 5.6, 9.8], [x - 1.6, 9.4]], { lift: 0.2, z: Z.hat + 1 }); } }, true);
export const antlers = hat("hat.antlers", (b) => {
  const draw = (k: (p: readonly Point[]) => Point[], lift: number) => { for (const p of [[[17, 11], [13, 6], [9, 0], [9, -8], [11, -8], [12, -1], [16, 5], [20, 10]], [[11, 2], [4, -1], [2, -7], [4, -7], [6, -3], [12, -1]], [[13, 5], [6, 5], [3, 2], [4.4, 1], [7, 3], [13, 2]], [[12, -2], [15, -6], [17, -6], [15, -1]]] as Point[][]) b.shape("head", "#b98a5c", k(p), { lift, z: Z.hat }); for (const [x, y] of [[9.4, 1], [6, 4], [14.6, 8]] as const) { b.shape("head", "#78a85c", k([[x - 2, y], [x, y - 2], [x + 2, y], [x, y + 1.6]]), { z: Z.hat + 1 }); } b.shape("head", "#f0a0b4", k(ellipse(16.4, 10.4, 2.4, 2.2)), { z: Z.hat + 2 }); };
  if (isSide(b)) { draw((p) => p.map(([x, y]) => [x + 4, y] as const), 0); return; } draw((p) => [...p], 0); draw((p) => mirror(p), -0.1);
}, true);
export const bridalVeil = hat("hat.bridal-veil", (b) => {
  const s = isSide(b), z = b.facing === "back" ? Z.hat : Z.behind; b.shape("head", "#f6f2fa", s ? [[14, 10], [10, 22], [4, 40], [2, 50], [18, 48], [21, 26], [22, 9]] : [[14, 9], [34, 9], [40, 26], [44, 48], [34, 50], [24, 48], [14, 50], [4, 48], [8, 26]], { z, grain: cloth, fade: { to: "#d8c8ec", from: 20, until: 52 } });
  for (const [x, y] of s ? [[4, 29], [7, 25], [6, 32]] : [[5, 29], [26, 29], [8, 25], [23, 25], [15, 30], [11, 28], [20, 28]]) b.dot("head", "#ffffff", x!, y!, 1, 1, z + 1); wreath(b, (x, y, i) => { b.shape("head", ["#fff4f0", "#f4b8c8", "#e8d8f4"][i % 3]!, ellipse(x, y, 2.3, 2.1), { z: Z.hat + 1 }); b.rect("head", "#f8d070", Math.round(x), Math.round(y), 1, 1, Z.hat + 2); });
}, true);
export const swatHelmet = hat("hat.swat-helmet", (b) => {
  const s = isSide(b); b.shape("head", "#2f3a52", s ? [[12.6, 19], [12, 10], [16, 4], [24, 2], [32, 4], [35, 10], [34.6, 14], [22, 15], [19, 22]] : [[12.4, 19], [12, 9], [16, 4], [24, 2], [32, 4], [36, 9], [35.6, 19], [32.6, 15], [15.4, 15]], { soft: false, lift: 0.05 });
  b.shape("head", "#1f2638", [[13, 13], [35, 13], [35, 15.4], [13, 15.4]]); if (b.facing === "back") { b.dot("head", "#55648a", 13, 6, 6, 1); return; }
  b.shape("head", "#58c8d8", s ? [[24, 7], [35, 7], [35.6, 12], [24, 12]] : [[14.6, 7], [33.4, 7], [34, 12], [14, 12]], { lift: 0.15, fade: { to: "#c8f8fc", from: 13, until: 6 } }); b.dot("head", "#ffffff", s ? 18 : 12, 5, 3, 1, Z.hat + 1); b.dot("head", "#e04a3c", s ? 9 : 21, 3, 2, 2, Z.hat + 1);
});
export const chefHat = hat("hat.chef", (b) => { for (const [x, y, r] of [[14.6, 7, 4.6], [33.4, 7, 4.6], [20, 3, 5], [28, 3, 5], [24, 6, 6]] as const) b.shape("head", "#fbf8f0", ellipse(x, y, r, r * 0.9)); b.shape("head", "#eee8dc", [[14.4, 9], [33.6, 9], [34, 15.4], [14, 15.4]], { grain: cloth }); });
export const spaceHelmet = hat("hat.space-helmet", (b) => {
  // 유리 너머로 얼굴이 보인다.
  const cx = isSide(b) ? 23.4 : 24, pts = (r: number, a0: number, a1: number): Point[] => Array.from({ length: 25 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / 24) * Math.PI) / 180; return [cx + Math.cos(a) * r, 16.4 + Math.sin(a) * r * 0.96] as const; });
  b.shape("head", "#dfe5f0", [...pts(15.4, 0, 360), ...pts(13, 360, 0)], { z: Z.hat, lift: 0.1 }); b.shape("head", "#a8b4cc", [[cx - 11, 26.4], [cx + 11, 26.4], [cx + 9, 30], [cx - 9, 30]], { z: Z.hat }); b.shape("head", "#e8743c", ellipse(cx - 14, 18, 2.4, 3.4), { z: Z.hat + 1 }); b.shape("head", "#e8743c", ellipse(cx + 14, 18, 2.4, 3.4), { z: Z.hat + 1 });
  if (b.facing === "back") b.shape("head", "#eef1f6", pts(13.4, 0, 360), { z: Z.hat - 0.5 }); else for (const [x, y] of [[8, 5], [7, 6], [7, 7], [9, 4]] as const) b.dot("head", "#ffffff", x, y, 1, 1, Z.hat + 2);
}, true);
export const starHood = hat("hat.star-hood", (b) => {
  const s = isSide(b); b.shape("head", "#3a4484", s ? [[30, 9], [24, 4.6], [16, 5], [10, 10], [6, 8], [9, 17], [11, 27], [19, 29.4], [19.6, 20], [25, 12]] : [[24, 3], [15, 5.6], [10.4, 14], [11.4, 26], [16, 30], [15.6, 20], [18, 12.4], [24, 10.4], [30, 12.4], [32.4, 20], [32, 30], [36.6, 26], [37.6, 14], [33, 5.6]], { grain: cloth }); if (b.facing === "back") b.shape("head", "#3a4484", [[13, 8], [35, 8], [37, 18], [34, 29], [14, 29], [11, 18]], { grain: cloth, soft: true });
  for (const [x, y] of s ? [[8, 9], [9, 14], [12, 5], [8, 17]] : b.facing === "back" ? [[12, 8], [18, 11], [13, 15], [20, 6], [10, 11]] : [[8, 9], [22, 11], [9, 15], [20, 5], [23, 16], [12, 5]]) b.dot("head", "#ffe6a0", x!, y!, 1, 1, Z.hat + 1);
}, true);
export const valkyrieHelm = hat("hat.valkyrie", (b) => {
  const s = isSide(b); b.shape("head", "#e8b84c", [[13, 14], [13.6, 7], [18, 3], [24, 1.6], [30, 3], [34.4, 7], [35, 14], [24, 12]], { lift: 0.08 }); b.shape("head", "#c88a34", [[22.6, 1], [25.4, 1], [26, 12.6], [22, 12.6]]);
  const wing = (k: (p: readonly Point[]) => Point[]) => { for (const [i, p] of ([[[14, 14], [6, 4], [2, -6], [9, 0], [15, 8]], [[13.6, 15], [4, 8], [-2, 1], [6, 4], [14, 11]], [[13, 16], [3, 12], [-3, 8], [5, 8.6], [13, 13]]] as Point[][]).entries()) b.shape("head", i % 2 ? "#e4d8c8" : "#fbf6ea", k(p), { z: Z.hat + 2 - i * 0.1 }); }; if (s) wing((p) => p.map(([x, y]) => [x + 6, y] as const)); else { wing((p) => [...p]); wing((p) => mirror(p)); } if (b.facing !== "back") b.dot("head", "#4f9ce0", s ? 18 : 15, 6, 2, 2, Z.hat + 3);
}, true);
export const phoenixPin = hat("hat.phoenix-pin", (b) => { if (b.facing === "back") { b.shape("head", "#e8642c", [[15, 12], [7, 4], [2, -4], [10, -1], [12, -8], [15, 0], [19, 6]], { fade: { to: "#ffd868", from: 0, until: -8 } }); b.shape("head", GOLD, ellipse(16, 11, 3, 2.6), { z: Z.hat + 1 }); return; } const x = isSide(b) ? 16 : 32; b.shape("head", "#e8642c", [[x, 12], [x + 8, 4], [x + 13, -4], [x + 5, -1], [x + 3, -8], [x, 0], [x - 4, 6]], { fade: { to: "#ffd868", from: 0, until: -8 } }); b.shape("head", GOLD, ellipse(x, 11, 3, 2.6), { z: Z.hat + 1 }); for (const [dx, n] of [[-1, 8], [1.6, 12], [4, 9]] as const) { b.shape("head", "#f0c868", [[x + dx - 0.7, 13], [x + dx + 0.7, 13], [x + dx + 0.7, 13 + n], [x + dx - 0.7, 13 + n]], { cast: false }); b.shape("head", "#d0405a", ellipse(x + dx, 13 + n, 1.3, 1.5), { cast: false }); } }, true);
export const headphones = hat("hat.headphones", (b) => { const s = isSide(b); b.shape("head", "#3a3f5c", s ? [[21, 5.6], [25, 5.6], [25.4, 18], [20.6, 18]] : [[12, 16], [13, 8], [18, 3.6], [24, 2.6], [30, 3.6], [35, 8], [36, 16], [33.6, 16], [32, 9.6], [28, 6.6], [24, 6], [20, 6.6], [16, 9.6], [14.4, 16]]); const cup = (x: number) => { b.shape("head", "#e8648c", ellipse(x, 18.4, s ? 4.4 : 3.2, 4.8), { z: Z.hat + 1 }); b.shape("head", "#ffd0dc", ellipse(x, 18.4, s ? 2.2 : 1.4, 2.4), { z: Z.hat + 2, cast: false }); }; if (s) cup(22.6); else { cup(12); cup(36); } }, true);

// ---- 안경과 가면 ----
export const mask = (id: string, draw: DrawnPart["draw"]): DrawnPart => ({ id, slot: "glasses", draw: (b) => { if (b.facing !== "back") draw(b); } });
export const visor = mask("glasses.cyber-visor", (b) => { const [x, w] = isSide(b) ? [15, 6] : [10, 12]; b.dot("head", "#28304a", x, 12, w, 1); b.dot("head", "#3fb8d0", x, 13, w, 2); b.dot("head", "#8ff0f8", x + 1, 13, w - 3, 1); b.dot("head", "#ffffff", x + 2, 13, 2, 1); b.dot("head", "#28304a", x, 15, w, 1); b.spark("head", "#a0f8ff", x + w - 2, 14, 0); });
export const heartShades = mask("glasses.heart-shades", (b) => { for (const x of isSide(b) ? [16] : [10, 17]) { const k = isSide(b) ? 0 : 0; b.dot("head", "#e0486c", x + k, 13, 2, 1); b.dot("head", "#e0486c", x + 3, 13, 2, 1); b.dot("head", "#e0486c", x, 14, 5, 1); b.dot("head", "#c03058", x + 1, 15, 3, 1); b.dot("head", "#c03058", x + 2, 16, 1, 1); b.dot("head", "#ffc8d4", x, 13, 1, 1); } if (front(b)) b.dot("head", "#e0486c", 15, 14, 2); });
export const skullMask = mask("glasses.skull-mask", (b) => { const s = isSide(b), x = s ? 15 : 11, w = s ? 6 : 10; b.dot("head", "#f0eadc", x, 16, w, 3); b.dot("head", "#cfc4b4", x, 19, w, 1); for (let i = 1; i < w; i += 2) b.dot("head", "#3a2c38", x + i, 17, 1, 2); b.dot("head", "#3a2c38", s ? x + 4 : 15, 16, 2, 1); });
export const crystalMask = mask("glasses.crystal-mask", (b) => { const s = isSide(b); b.shape("head", "#7fb8f0", s ? [[24, 19], [33, 18], [35, 21], [30, 25], [25, 23.6]] : [[15.6, 19], [22, 19.4], [24, 21], [26, 19.4], [32.4, 19], [31, 24.6], [26.4, 23.6], [24, 22.4], [21.6, 23.6], [17, 24.6]], { lift: 0.1, z: Z.glasses - 1 }); for (const x of s ? [17] : [12, 18]) { b.dot("head", "#1d2a4c", x, 14, 2, 2); b.dot("head", "#d8f4ff", x, 14, 1, 1); } both(b, "head", "#d8ecff", s ? [[33, 18], [38, 12], [34, 21]] : [[16, 19], [9, 12], [14, 22]], { lift: 0.2 }); });
export const flowerPatch = mask("glasses.rose-patch", (b) => { const x = isSide(b) ? 27 : 28; b.shape("head", "#5f9450", [[x - 5, 23], [x, 20], [x + 1, 25]]); b.shape("head", "#d0405a", ellipse(x, 21.6, 3.8, 3.6)); b.shape("head", "#8a2440", [[x - 2, 21], [x, 23.4], [x + 2.4, 21], [x, 19.6]], { cast: false }); b.shape("head", "#f08a9c", ellipse(x - 0.4, 21.2, 1, 0.9), { cast: false }); });
export const goggles = mask("glasses.brass-goggles", (b) => { const s = isSide(b); b.dot("head", "#5a3c34", s ? 9 : 9, 8, s ? 12 : 14, 2, Z.hat - 1); for (const x of s ? [15] : [11, 17]) { b.dot("head", "#d9a040", x, 6, 4, 5, Z.hat - 1); b.dot("head", "#7a4a2c", x, 10, 4, 1, Z.hat - 1); b.dot("head", "#58b8a8", x + 1, 7, 2, 3, Z.hat - 1); b.dot("head", "#d8fff4", x + 1, 7, 1, 1, Z.hat - 1); } });

// ---- 소품 ----
export const extra = (id: string, draw: DrawnPart["draw"]): DrawnPart => ({ id, slot: "accessory", draw });
export const around = (b: Brush, color: string, paint?: Paint) => b.shape("torso", color, isSide(b) ? [[19.6, 27.4], [28.8, 27.4], [28.4, 31.4], [20, 31.6]] : [[17.4, 28.6], [21, 27.4], [27, 27.4], [30.6, 28.6], [29, 32], [24, 33.4], [19, 32]], { z: Z.head + 1, soft: true, ...paint });
export const furStole = extra("accessory.fur-stole", (b) => { b.shape("torso", "#f0e8dc", isSide(b) ? [[16, 27], [29, 27], [30, 33], [22, 36], [15, 34]] : [[10, 33], [16, 27], [32, 27], [38, 33], [33, 37], [24, 34], [15, 37]], { z: Z.head + 1, soft: true, grain: "hair" }); if (front(b)) { for (const x of [15, 29.4]) b.shape("torso", "#d8c8b4", [[x, 35], [x + 4, 35], [x + 4.4, 45], [x + 2, 48], [x - 0.6, 45]], { z: Z.head + 1, grain: "hair" }); b.shape("torso", GOLD, ellipse(24, 33.4, 1.9, 1.9), { z: Z.head + 2 }); } });
export const jewelNecklace = extra("accessory.jewel-necklace", (b) => { const pts = isSide(b) ? [[15, 19], [16, 20], [17, 20], [18, 19]] : [[12, 19], [13, 20], [14, 21], [15, 22], [16, 22], [17, 21], [18, 20], [19, 19]]; pts.forEach(([x, y], i) => b.dot("torso", i % 2 ? "#ffe9a8" : "#e0a840", x!, y!, 1, 1, Z.head + 1)); if (front(b)) { b.shape("torso", GOLD, [[24, 32.4], [27, 35], [24, 39], [21, 35]], { z: Z.head + 1 }); b.dot("torso", "#d8405c", 15, 23, 2, 2, Z.head + 2); b.dot("torso", "#ffd0d8", 15, 23, 1, 1, Z.head + 2); } });
export const honorSash = extra("accessory.honor-sash", (b) => { if (!isSide(b)) { const p: Point[] = [[17.6, 30], [21.4, 28.4], [31, 39.4], [28.4, 42]]; b.shape("torso", "#c03c50", front(b) ? p : mirror(p), { z: Z.coat + 4, grain: cloth }); const q: Point[] = [[18.8, 29.4], [20, 29], [30, 40.4], [29.2, 41.2]]; b.shape("torso", "#f8e0a0", front(b) ? q : mirror(q), { z: Z.coat + 5, cast: false }); } else b.shape("torso", "#c03c50", [[20, 34.6], [28, 34.6], [28, 37], [20, 37]], { z: Z.coat + 4 }); if (front(b)) { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.shape("torso", i % 2 ? GOLD : "#f8dc8c", [[30, 42], [30 + Math.cos(a - 0.4) * 2.6, 42 + Math.sin(a - 0.4) * 2.6], [30 + Math.cos(a) * 5, 42 + Math.sin(a) * 5], [30 + Math.cos(a + 0.4) * 2.6, 42 + Math.sin(a + 0.4) * 2.6]], { z: Z.hand + 2 }); } b.shape("torso", "#4f8ce0", ellipse(30, 42, 1.7, 1.7), { z: Z.hand + 3 }); } });
export const radioSet = extra("accessory.police-radio", (b) => { if (b.facing !== "back") { const x = isSide(b) ? 26 : 29; b.shape("torso", "#23283c", [[x, 30], [x + 4, 30], [x + 4, 36], [x, 36]], { z: Z.neck + 4 }); b.shape("torso", "#23283c", [[x + 2.6, 24], [x + 4, 24], [x + 4, 30], [x + 2.6, 30]], { z: Z.neck + 4 }); b.rect("torso", "#58e0a0", x + 1, 31, 2, 1, Z.neck + 5); b.rect("torso", "#8a94b0", x + 1, 33, 2, 2, Z.neck + 5); for (const [u, v] of [[16, 26], [15, 27], [15, 28], [16, 29], [17, 30]] as const) b.dot("torso", "#23283c", u + (isSide(b) ? 0 : 2), v - 1, 1, 1, Z.neck + 4); } const w = isSide(b) ? 5 : 8, x = isSide(b) ? 13 : 12; b.dot("torso", "#23283c", x, 25, w, 1, Z.coat + 5); b.dot("torso", "#c4ccd8", x + 1, 26, 2, 2, Z.coat + 5); b.dot("torso", "#c4ccd8", x + w - 2, 26, 2, 1, Z.coat + 5); });
export const bellCollar = extra("accessory.bell-collar", (b) => { around(b, "#c83c50", { lift: 0 }); if (b.facing !== "back") { const x = isSide(b) ? 27 : 24; b.shape("torso", "#f0c04c", ellipse(x, 33.6, 3, 3), { z: Z.head + 2 }); b.dot("torso", "#7a4a20", Math.round(x / 1.5) - 1, 23, 2, 1, Z.head + 3); } else both(b, "torso", "#c83c50", [[24, 30], [16, 26], [16, 34]], { z: Z.head + 2 }); });
export const silkBow = extra("accessory.silk-bow", (b) => { if (b.facing === "back") { around(b, "#5a6cc8"); return; } const x = isSide(b) ? 26 : 24; for (const k of isSide(b) ? [-1] : [-1, 1]) { b.shape("torso", "#5a6cc8", [[x, 31], [x + k * 9, 26.6], [x + k * 9.4, 35.6]], { z: Z.head + 1, grain: cloth }); b.shape("torso", "#4456ac", [[x, 31], [x + k * 5.6, 42], [x + k * 2, 41]], { z: Z.head + 0.5, grain: cloth }); } b.shape("torso", GOLD, ellipse(x, 31, 2, 2), { z: Z.head + 2 }); b.dot("torso", "#8fe0f8", Math.round(x / 1.5) - 1, 20, 1, 1, Z.head + 3); });
export const hipFlowers = extra("accessory.hip-flowers", (b) => { const x = isSide(b) ? 19 : front(b) ? 17 : 31; for (const [dx, dy, c] of [[0, 0, "#e8648c"], [4, 2, "#f8d070"], [-3.6, 2.6, "#a88af0"], [1, 5, "#fff0ea"]] as const) { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.shape("torso", c, ellipse(x + dx + Math.cos(a) * 1.5, 37 + dy + Math.sin(a) * 1.5, 1.4, 1.4), { z: Z.hand + 1, lift: 0.1 }); } b.rect("torso", "#fff4c0", x + dx, 37 + dy, 1, 1, Z.hand + 2); } for (const dx of [-2, 2, 5]) b.shape("torso", "#5f9c5c", [[x + dx - 0.8, 43], [x + dx + 0.8, 43], [x + dx + 1, 52], [x + dx - 0.6, 53]], { z: Z.hand + 0.5 }); });
export const potionBelt = extra("accessory.potion-belt", (b) => { const s = isSide(b); b.shape("torso", "#6a4433", s ? [[19.8, 35.6], [28, 35.6], [28, 38], [19.8, 38]] : [[18.2, 35], [29.8, 36.4], [30, 39], [18, 37.6]], { z: Z.coat + 5 }); for (const [x, c] of s ? ([[22, "#58c8e8"], [26, "#e8648c"]] as const) : ([[18.4, "#58c8e8"], [22.4, "#e8648c"], [26.4, "#8fe08a"], [30, "#f8c850"]] as const)) { b.shape("torso", c, ellipse(x, 41, 1.9, 2.3), { z: Z.hand + 1, lift: 0.15 }); b.rect("torso", "#b98a5c", x - 0.5, 37.4, 1, 1, Z.hand + 1); b.rect("torso", "#ffffff", x - 1, 40, 1, 1, Z.hand + 2); } });
export const windScarf = extra("accessory.wind-scarf", (b) => { around(b, "#d8443c", { grain: cloth }); const z = b.facing === "back" ? Z.head + 2 : Z.behind + 1; b.shape("float", "#d8443c", isSide(b) ? [[21, 28], [12, 26], [2, 30], [-10, 25], [-20, 28], [-11, 31], [1, 36], [12, 33], [21, 32]] : [[27, 28], [36, 25], [46, 29], [56, 23], [66, 25], [58, 30], [47, 35], [36, 32], [27, 32]], { z, soft: true, grain: cloth, fade: { to: "#f8a04c", from: 32, until: 24 } }); b.shape("float", "#b83038", isSide(b) ? [[21, 30], [10, 34], [0, 41], [-12, 39], [-1, 46], [12, 40], [21, 33]] : [[27, 30], [38, 34], [48, 41], [60, 39], [49, 46], [36, 40], [27, 33]], { z: z - 0.1, soft: true, grain: cloth }); });
export const goldBadge = extra("accessory.gold-badge", (b) => { if (b.facing === "back") return; const x = isSide(b) ? 25 : 28; b.shape("torso", "#c88a34", Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2.6 : 5.4; return [x + Math.cos(a) * r, 34 + Math.sin(a) * r] as const; }), { z: Z.head + 1 }); b.shape("torso", "#ffe08a", ellipse(x, 34, 2.4, 2.4), { z: Z.head + 2, lift: 0.1 }); b.dot("torso", "#34508a", Math.round(x / 1.5) - 1, 24, 1, 1, Z.head + 3); });

// ---- 신발 ----
export const dressed = (base: DrawnPart, more: (b: Brush) => void): DrawnPart => ({ ...base, draw(b) { base.draw(b); more(b); } });
export const each = (b: Brush, draw: (leg: "legL" | "legR", x: number, k: 1 | -1) => void) => { if (isSide(b)) draw("legL", 25, 1); else { draw("legL", 19, -1); draw("legR", 29, 1); } };
export const flameBoots = dressed(shoes("shoes.flame-boots", "#5a2430", "#e8642c", 47.6, "#ffb43c"), (b) => each(b, (leg, x, k) => { b.shape(leg, "#f0762c", [[x - 3, 56], [x - 2, 50], [x, 53], [x + k, 48], [x + 2, 53], [x + 3, 51], [x + 3, 56]], { z: Z.shoes + 2, cast: false, fade: { to: "#ffe08a", from: 50, until: 57 } }); }));
export const crystalBoots = dressed(shoes("shoes.crystal-boots", "#7f9cf0", "#c8f0ff", 47, "#e4f6ff"), (b) => each(b, (leg, x, k) => { b.shape(leg, "#d8f4ff", [[x + k * 2, 54], [x + k * 7, 45], [x + k * 4, 55]], { z: Z.shoes + 2, lift: 0.2 }); b.shape(leg, "#ffffff", [[x - 1, 52], [x, 49], [x + 1, 52], [x, 55]], { z: Z.shoes + 2, cast: false }); }));
export const swatBoots = dressed(shoes("shoes.swat-boots", "#28304a", "#141a28", 46.6, "#4a5878"), (b) => each(b, (leg, x) => { b.shape(leg, "#4a5878", [[x - 2.4, 48], [x + 2.4, 48], [x + 2, 51.4], [x - 2, 51.4]], { z: Z.shoes + 2 }); }));
export const rollerSkates = dressed(shoes("shoes.roller-skates", "#f0f0f4", "#e8648c", 48.6, "#e8648c"), (b) => each(b, (leg, x) => { for (const d of [-2.4, 2.4]) b.shape(leg, "#f8c84c", ellipse(x + d, 59, 1.5, 1.5), { z: Z.shoes + 2 }); }));
export const bearSlippers = dressed(shoes("shoes.bear-slippers", "#b47a4c", "#7a4a34", 54), (b) => each(b, (leg, x) => { for (const d of [-2.6, 2.6]) b.shape(leg, "#b47a4c", ellipse(x + d, 53.6, 1.5, 1.4), { z: Z.shoes + 1 }); b.shape(leg, "#f0d8ac", ellipse(x, 57.4, 1.9, 1.3), { z: Z.shoes + 2, cast: false }); }));
export const ballet = dressed(shoes("shoes.ballet", "#f4a8bc", "#c86a84", 55.4), (b) => { if (b.facing !== "back") each(b, (leg, x) => { for (const y of [47, 50, 53]) b.shape(leg, "#f4a8bc", [[x - 2, y], [x + 2, y + 1.4], [x + 2, y + 2.4], [x - 2, y + 1]], { z: Z.shoes + 1, cast: false }); }); });
export const cloudBoots = dressed(shoes("shoes.cloud-boots", "#dce4f8", "#a8b4e0", 50, "#ffffff"), (b) => each(b, (leg, x) => { for (const [dx, dy, r] of [[-4, 57, 2.6], [4, 57, 2.6], [0, 57.6, 3], [-2, 55, 2]] as const) b.shape(leg, "#ffffff", ellipse(x + dx, dy, r, r * 0.8), { z: Z.shoes + 2 }); }));
export const jokerShoes = dressed(shoes("shoes.jester-shoes", "#7c3f9c", "#3a2c54", 52, "#e8b44c"), (b) => each(b, (leg, x, k) => { b.shape(leg, "#7c3f9c", [[x + k * 2, 55], [x + k * 7, 55.6], [x + k * 9, 51], [x + k * 6.4, 53], [x + k * 3, 52.6]].map(([u, v]) => [u!, v!] as const), { z: Z.shoes + 1 }); b.shape(leg, "#f8d060", ellipse(x + k * 9, 50.6, 1.4, 1.4), { z: Z.shoes + 2 }); }));
